<template>
  <svg class="chart" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaLabel">
    <defs>
      <linearGradient :id="`gCool-${uid}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8fbcd8" /><stop offset="1" stop-color="#cfe2ef" />
      </linearGradient>
      <linearGradient :id="`gHot-${uid}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1b6da3" /><stop offset="1" stop-color="#4d9ac9" />
      </linearGradient>
    </defs>

    <g v-for="(row, i) in gridRows" :key="`g${i}`">
      <line class="grid-line" :x1="pad.l" :y1="row.y" :x2="W - pad.r" :y2="row.y" />
      <text
        :x="pad.l - 8"
        :y="row.y + 3.5"
        text-anchor="end"
        font-size="11"
        fill="#7d8fa1"
        font-family="var(--font-num)"
      >{{ row.label }}</text>
    </g>

    <g v-for="(bar, i) in bars" :key="`b${i}`" class="bar-row">
      <title>{{ labels[i] }}：{{ values[i] }} {{ unit }}</title>
      <rect :x="bar.x" :y="bar.y" :width="bar.w" :height="bar.h" rx="2" :fill="`url(#${i === peakIndex ? 'gHot' : 'gCool'}-${uid})`" />
      <text
        v-if="i === peakIndex"
        :x="bar.x + bar.w / 2"
        :y="bar.y - 7"
        text-anchor="middle"
        font-size="11"
        font-weight="600"
        fill="#155583"
        font-family="var(--font-num)"
      >{{ barLabel(i) }}</text>
      <text :x="bar.x + bar.w / 2" :y="H - 8" text-anchor="middle" font-size="11" fill="#5a6e82">{{ labels[i] }}</text>
    </g>

    <line class="axis-line" :x1="pad.l" :y1="pad.t + ih" :x2="W - pad.r" :y2="pad.t + ih" />
  </svg>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { TWEEN_DURATION, interpolateValues } from "../utils/tween";

const props = defineProps({
  values: { type: Array, default: () => [] },
  labels: { type: Array, default: () => [] },
  unit: { type: String, default: "场" },
  ariaLabel: { type: String, default: "月度趋势图" },
});

const W = 660;
const H = 236;
const pad = { t: 18, r: 12, b: 28, l: 40 };
const ih = H - pad.t - pad.b;
const uid = `c${Math.random().toString(36).slice(2, 8)}`;

function toNumbers(list) {
  return (Array.isArray(list) ? list : []).map((v) => Number(v) || 0);
}

// 界面用中间值渲染：切换年/月时柱子和峰值数字逐帧补间，而不是瞬间跳变
const displayValues = ref(toNumbers(props.values));
let frameId = 0;
let from = [...displayValues.value];
let to = [...displayValues.value];
let startTs = 0;

function step(ts) {
  if (!startTs) startTs = ts;
  const progress = Math.min(1, (ts - startTs) / TWEEN_DURATION);
  displayValues.value = interpolateValues(from, to, progress);
  if (progress < 1) {
    frameId = requestAnimationFrame(step);
    return;
  }
  frameId = 0;
  displayValues.value = [...to];
}

function tweenTo(next) {
  from = [...displayValues.value];
  to = toNumbers(next);
  startTs = 0;
  if (frameId) cancelAnimationFrame(frameId);
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    displayValues.value = [...to];
    frameId = 0;
    return;
  }
  frameId = requestAnimationFrame(step);
}

watch(() => props.values, (next) => tweenTo(next), { deep: true });

onBeforeUnmount(() => {
  if (frameId) cancelAnimationFrame(frameId);
});

const maxValue = computed(() => {
  const m = Math.max(...toNumbers(props.values), 1);
  return Math.max(10, Math.ceil(m / 10) * 10);
});

const peakIndex = computed(() => {
  const list = toNumbers(props.values);
  if (!list.length) return -1;
  return list.indexOf(Math.max(...list));
});

const gridRows = computed(() =>
  Array.from({ length: 5 }, (_, i) => ({
    y: pad.t + ih - (ih * i) / 4,
    label: ((maxValue.value * i) / 4).toFixed(0),
  }))
);

const bars = computed(() => {
  const values = displayValues.value;
  const n = values.length || 1;
  const gap = (W - pad.l - pad.r) / n;
  const bw = Math.min(28, gap * 0.46);
  return values.map((v, i) => {
    const h = (v / maxValue.value) * ih;
    return {
      x: pad.l + gap * i + (gap - bw) / 2,
      y: pad.t + ih - h,
      w: bw,
      h: Math.max(h, 1),
    };
  });
});

function barLabel(i) {
  return Math.round(displayValues.value[i] ?? 0);
}
</script>
