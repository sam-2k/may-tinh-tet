/**
 * Format exact VND amounts compactly for a fast card table UI.
 * Examples:
 *  0 -> "0"
 *  5000 -> "5k"
 *  -20000 -> "-20k"
 *  150000 -> "+150k" (with showSign)
 *  1500000 -> "1.5M"
 */
export function formatVND(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : showSign && amount > 0 ? '+' : '';

  if (abs === 0) return '0';
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    const formatted = Number.isInteger(m) ? m.toString() : m.toFixed(2).replace(/\.?0+$/, '');
    return `${sign}${formatted}M`;
  }
  if (abs >= 1_000 && abs % 1_000 === 0) {
    return `${sign}${abs / 1_000}k`;
  }
  return `${sign}${abs.toLocaleString('vi-VN')}đ`;
}

export function formatFullVND(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}${Math.abs(rounded).toLocaleString('vi-VN')}đ`;
}

export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
