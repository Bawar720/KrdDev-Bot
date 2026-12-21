const units = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

export function parseDuration(input, { min = 1_000, max = 28 * 86_400_000 } = {}) {
  const match = /^(\d{1,5})(s|m|h|d|w)$/i.exec(String(input).trim());
  if (!match) return null;
  const value = Number(match[1]) * units[match[2].toLowerCase()];
  return value >= min && value <= max ? value : null;
}

export function humanDuration(ms) {
  const parts = [];
  let remaining = Math.max(0, ms);
  for (const [name, unit] of [['d', units.d], ['h', units.h], ['m', units.m], ['s', units.s]]) {
    const count = Math.floor(remaining / unit);
    if (count) parts.push(`${count}${name}`);
    remaining %= unit;
  }
  return parts.join(' ') || '0s';
}
