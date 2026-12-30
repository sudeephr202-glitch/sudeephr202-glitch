import { readFileSync } from 'node:fs';
export const config = JSON.parse(readFileSync(new URL('config.json', import.meta.url), 'utf8'));
export const day = 86400000;
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
export const pretty = (date, year = false) =>
  date
    ? new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(year ? { year: 'numeric' } : {}),
        timeZone: 'UTC',
      })
    : '';
export function dates(end) {
  const t = Date.parse(end + 'T00:00:00Z');
  return Array.from({ length: 365 }, (_, i) => iso(t - (364 - i) * day));
}
export function streaks(days) {
  let current = [],
    longest = [];
  days.forEach(({ date, count }, i) => {
    if (count > 0) {
      current.push(date);
      if (current.length >= longest.length) longest = current.slice();
    } else if (i < days.length - 1) current = []; // Today is still open.
  });
  return { current, longest, total: days.reduce((s, v) => s + v.count, 0) };
}
export function percentages(bytes) {
  const entries = Object.entries(bytes)
    .filter(([, v]) => v > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (!total) return [];
  if (entries.length > 6) entries.push(['Other', entries.splice(5).reduce((s, [, n]) => s + n, 0)]);
  const rows = entries.map(([name, n]) => ({
    name,
    raw: (100 * n) / total,
    value: Math.floor((100 * n) / total),
  }));
  const extra = 100 - rows.reduce((s, v) => s + v.value, 0);
  [...rows]
    .sort((a, b) => b.raw - b.value - (a.raw - a.value))
    .slice(0, extra)
    .forEach((v) => v.value++);
  return rows;
}
// A fixed demonstration for offline rendering. It is never written to the API cache.
export function example() {
  const days = dates('2026-12-30').map((date, i) => {
    const r = (i * 19 + Math.floor(i / 9) * 7) % 43;
    const count =
      (i >= 212 && i <= 230) || i >= 359
        ? 2 + (i % 9)
        : i === 211 || i === 231 || i === 358 || r < 23
          ? 0
          : 1 + ((i * 19) % 11);
    return { date, count };
  });
  return {
    sample: true,
    username: config.username,
    days,
    commits: 318,
    prs: 24,
    issues: 13,
    stars: 42,
    repos: 16,
    followers: 37,
    languages: { Python: 44, JavaScript: 23, HTML: 14, Java: 9, CSS: 7, Other: 3 },
  };
}
