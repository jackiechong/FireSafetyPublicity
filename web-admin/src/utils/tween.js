/**
 * 数值补间：给自绘图表做和 ECharts 一致的过渡动画。
 * 与「统计分析」页的默认动画对齐：600ms + easeOutCubic。
 */

export const TWEEN_DURATION = 600;

/** easeOutCubic：1 - (1 - t)^3 */
export function easeOutCubic(t) {
  const x = Math.min(1, Math.max(0, Number(t) || 0));
  return 1 - (1 - x) ** 3;
}

/**
 * 按进度把 from 补间到 to，返回渲染用的中间值。
 * progress=0 返回起点，progress=1 精确返回终点；两边长度不一致时按 0 处理。
 */
export function interpolateValues(from, to, progress) {
  const a = Array.isArray(from) ? from : [];
  const b = Array.isArray(to) ? to : [];
  const eased = easeOutCubic(progress);
  const count = Math.max(a.length, b.length);
  return Array.from({ length: count }, (_, i) => {
    const start = Number(a[i]) || 0;
    const end = Number(b[i]) || 0;
    return start + (end - start) * eased;
  });
}
