<template>{{ text }}</template>

<script setup>
/**
 * 数字滚动：KPI 数值变化时从旧值补间到新值，与图表动画同步（600ms easeOutCubic）。
 * 首屏直接显示目标值，不做"从 0 开始"的入场动画。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { TWEEN_DURATION, easeOutCubic } from "../utils/tween";
import { formatNumber } from "../utils/number";

const props = defineProps({
  value: { type: Number, default: 0 },
  /** 小数位，0 表示整数 */
  decimals: { type: Number, default: 0 },
  /** 是否给整数部分加千分位（如 12,345） */
  group: { type: Boolean, default: false },
  /** 前后缀，例如 unit="小时" 时渲染为 12.5小时（放在组件外由页面控制也可以） */
  suffix: { type: String, default: "" },
});

const current = ref(Number(props.value) || 0);
let frameId = 0;
let from = current.value;
let to = current.value;
let startTs = 0;

function step(ts) {
  if (!startTs) startTs = ts;
  const progress = Math.min(1, (ts - startTs) / TWEEN_DURATION);
  current.value = from + (to - from) * easeOutCubic(progress);
  if (progress < 1) {
    frameId = requestAnimationFrame(step);
    return;
  }
  frameId = 0;
  current.value = to;
}

watch(
  () => props.value,
  (next) => {
    const target = Number(next) || 0;
    if (target === to && !frameId) return;
    from = current.value;
    to = target;
    startTs = 0;
    if (frameId) cancelAnimationFrame(frameId);
    const reduceMotion =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      frameId = 0;
      current.value = target;
      return;
    }
    frameId = requestAnimationFrame(step);
  }
);

onBeforeUnmount(() => {
  if (frameId) cancelAnimationFrame(frameId);
});

const text = computed(
  () => formatNumber(current.value, { decimals: props.decimals, group: props.group }) + (props.suffix || "")
);
</script>
