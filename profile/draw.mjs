import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subset from 'subset-font';
import * as icons from 'simple-icons';
const require = createRequire(import.meta.url);
const font = await readFile(
  require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'),
);
const fonts = new Map();
export const palettes = {
  dark: {
    bg: '#140A0B',
    line: '#2E1A1C',
    fg: '#FBF3EC',
    sub: '#A98F8B',
    s: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    face: ['#FFD0C6', '#FF9F98', '#FF7775', '#EA4B50', '#C11D27', '#901016', '#630C12'],
    langs: ['#FF5A5E', '#B71921', '#FFA7A2', '#B18AE3', '#69BDBA', '#E9AB63'],
  },
  light: {
    bg: '#FBF3EC',
    line: '#EAD3CC',
    fg: '#1E0B0C',
    sub: '#7A5E5A',
    s: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    face: ['#FAD7CF', '#F8B4AA', '#F48E82', '#E74947', '#CA1921', '#970C12', '#4E0609'],
    langs: ['#CF1620', '#8C0A10', '#F28479', '#7951AB', '#287979', '#AE631C'],
  },
};
export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export const r = (n) => +n.toFixed(2);
export const box = (x, y, w, h, color, rad = 0, extra = '') =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${rad}" fill="${color}"${extra}/>`;
export const path = (d, col, w = 2, extra = '') =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
export const group = (content, attr = '') => `<g${attr}>${content}</g>`;
const local = {
  siLinkedin: 'M3 3h18v18H3z M7 10v7 M7 7v.15 M11 10v7 M11 13a3 3 0 0 1 6 0v4',
  mail: 'M2 5h20v14H2z M2 6l10 7 10-7',
  branch: 'M6 5v14M6 14c0-4 12-1 12-9M4 3h4v4H4zM16 3h4v4h-4zM4 17h4v4H4z',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  stack: 'M12 2 1 8l11 6 11-6z M2 12l10 6 10-6 M2 16l10 6 10-6',
  chart: 'M4 20v-7h3v7z M11 20V4h3v16z M18 20V9h3v11z',
  code: 'M7 6l-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18',
  calendar: 'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 15h1 M14 15h2',
  repo: 'M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14 M8 7h6 M8 11h3',
  arrow: 'M5 19 19 5 M6 5h13v13',
  prompt: 'M3 5l7 7-7 7 M12 19h9',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
};
export function icon(name, x, y, size, color) {
  const draw = icons[name]?.path
    ? `<path fill="${color}" d="${icons[name].path}"/>`
    : path(local[name] || local.code, color, 1.85);
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${draw}</g>`;
}
export function wrap(text, max) {
  const lines = [];
  for (let s = text.trim(); s;) {
    if (s.length <= max) {
      lines.push(s);
      break;
    }
    const n = Math.max(s.lastIndexOf(' ', max), s.lastIndexOf('-', max - 1) + 1);
    const at = n > max * 0.38 ? n : max;
    lines.push(s.slice(0, at).trim());
    s = s.slice(at).trim();
  }
  return lines;
}
export function frame(width, height, c, title) {
  let chars = '',
    css = '',
    out = '';
  const rules = new Set();
  function text(x, y, label, size = 22, color = c.fg, anchor = 'start', maxWidth = Infinity, extra = '') {
    const value = String(label);
    chars += value;
    const px = Math.min(size, maxWidth / Math.max(0.6 * value.length, 1));
    return `<text x="${r(x)}" y="${r(y)}" text-anchor="${anchor}" font-size="${r(px)}" fill="${color}"${extra}>${esc(value)}</text>`;
  }
  function fx(step = 0, mode = 'pop') {
    const n = Math.max(0, Math.min(33, Math.round(step))),
      id = mode + n;
    if (!rules.has(id)) {
      const start = {
        pop: 'scale(.14)',
        flip: 'scaleX(.03)',
        drop: 'translateY(-26px)',
        rise: 'translateY(8px)',
        draw: 'scaleY(0)',
        fill: 'scaleX(0)',
      }[mode];
      const end = n + (mode === 'flip' ? 4 : 2.6);
      css += `.${id}{animation-name:${id};transform-origin:${mode === 'draw' ? '50% 0%' : mode === 'fill' ? '0% 50%' : 'center'}}@keyframes ${id}{0%,${n}%{opacity:0;transform:${start}}${end}%,93%{opacity:1;transform:none}99%,100%{opacity:0;transform:none}}`;
      rules.add(id);
    }
    return ` class="motion ${id}"`;
  }
  function heading(symbol, title, side = '', isSample = false) {
    add(group(icon(symbol, 32, 27, 30, c.s[4]) + text(77, 51, title, 29), fx(0, 'rise')));
    if (isSample) add(group(text(width - 32, 49, 'Sample data', 18, c.s[4], 'end'), fx(2, 'rise')));
    else if (side) add(group(text(width - 32, 49, side, 18, c.sub, 'end'), fx(2, 'rise')));
  }
  function add(s) {
    out += s;
  }
  function motion(rule) {
    css += rule;
  }
  async function svg() {
    const alphabet = [...new Set([...chars])].sort().join('');
    if (!fonts.has(alphabet))
      fonts.set(alphabet, (await subset(font, alphabet, { targetFormat: 'woff2' })).toString('base64'));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
@font-face{font-family:JB;src:url(data:font/woff2;base64,${fonts.get(alphabet)}) format("woff2");font-weight:600}
text{font-family:JB,monospace;font-weight:600;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
.motion{animation:12s cubic-bezier(.22,.7,.28,1) infinite both;transform-box:fill-box}
${css}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${box(1, 1, width - 2, height - 2, c.bg, 23, ` stroke="${c.line}" stroke-width="2"`)}
${out}
</svg>\n`;
  }
  return { text, fx, heading, add, motion, svg };
}
