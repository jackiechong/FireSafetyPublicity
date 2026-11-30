/**
 * 数字展示格式化：KPI 等场景统一用这里，避免各处 toFixed / toLocaleString 写法不一致。
 */

/**
 * @param {number} value 原始数值
 * @param {{ decimals?: number, group?: boolean }} options decimals 小数位，group 是否给整数部分加千分位
 * @returns {string} 例如 1234.56 → "1234.6" / "1,234.6"
 */
export function formatNumber(value, options = {}) {
  const { decimals = 0, group = false } = options;
  const num = Number(value) || 0;
  const rounded = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  const [int, dec] = rounded.split(".");
  const head = group ? Number(int).toLocaleString("zh-CN") : int;
  return dec ? `${head}.${dec}` : head;
}
