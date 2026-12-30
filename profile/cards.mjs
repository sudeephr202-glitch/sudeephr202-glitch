import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { config as cfg, pretty, streaks, percentages } from './model.mjs';
import { box, group, frame, path, icon, wrap, r } from './draw.mjs';

const letters = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};
async function photo() {
  let img = sharp(fileURLToPath(new URL(cfg.portrait.file, import.meta.url)))
    .rotate()
    .flatten({ background: '#fff' });
  if (cfg.portrait.crop) img = img.extract(cfg.portrait.crop);
  return img.resize(40, 40, { fit: 'cover' }).greyscale().raw().toBuffer();
}
const pixels = await photo();
export function header(c) {
  const { add, text, fx, motion, svg } = frame(
    1280,
    420,
    c,
    cfg.fullName + ' · ' + cfg.role + ' · ' + cfg.location,
  );
  for (let i = 0; i < 1600; i++) {
    const x = i % 40,
      y = Math.floor(i / 40),
      v = pixels[i];
    const level = [222, 202, 176, 139, 91, 49].filter((t) => v < t).length;
    const fill = v >= cfg.portrait.emptyAbove ? c.s[0] : c.face[level];
    add(box(35 + x * 8.8, 35 + y * 8.8, 7.35, 7.35, fill, 1.65, fx((x + y) * 0.185)));
  }
  const l = 439,
    span = 792,
    name = cfg.name.trim().toUpperCase();
  if (!/^[A-Z ]{1,8}$/.test(name)) throw Error('Header name must use 1-8 A-Z letters');
  add(
    group(
      icon('siGithub', l, 46, 28, c.s[4]) +
        text(l + 42, 68, '@' + cfg.username, 22, c.sub) +
        text(1230, 68, cfg.fullName, 22, c.fg, 'end'),
      fx(0, 'rise'),
    ),
  );
  const cols = name.length * 6 - 1,
    pitch = Math.min(23, span / cols),
    size = pitch * 0.856,
    ox = l,
    oy = 195 - 3.5 * pitch,
    allCols = Math.floor(span / pitch + 0.05);
  let noise = '',
    mask = '',
    rain = '';
  for (let x = 0; x < allCols; x++)
    for (let y = 0; y < 9; y++) {
      const X = ox + pitch * x,
        Y = oy + pitch * (y - 1),
        square = (fill, attr = '') => box(X, Y, size, size, fill, Math.min(4, r(pitch * 0.18)), attr);
      const on =
        x < cols && x % 6 < 5 && y > 0 && y < 8 && letters[name[Math.floor(x / 6)]][y - 1] & (16 >> (x % 6));
      const v = Math.abs(Math.sin(33.21 * x + 5.73 * y + 3) * 143.713) % 1;
      add(square(c.s[0]));
      if (v > 0.3) noise += square(c.s[v > 0.96 ? 4 : v > 0.83 ? 3 : v > 0.6 ? 2 : 1]);
      if (on) {
        rain += square(c.s[4], fx(4 + (x / cols) * 13 + y * 0.25));
        mask += square('white');
      }
    }
  add(group(noise, ' class="noise" opacity="0"'));
  add(rain);
  add(
    `<defs><clipPath id="letters">${mask}</clipPath><linearGradient id="beam"><stop stop-color="${c.fg}" stop-opacity="0"/><stop offset=".5" stop-color="${c.bg === '#140A0B' ? '#ffffff' : '#ff6b5e'}" stop-opacity=".78"/><stop offset="1" stop-color="${c.fg}" stop-opacity="0"/></linearGradient></defs>`,
  );
  add(
    group(
      box(240, 70, 165, 250, 'url(#beam)', 0, ' class="sweep" opacity="0"'),
      ' clip-path="url(#letters)"',
    ),
  );
  motion(`.noise{animation:noise 12s linear infinite}.sweep{animation:sweep 12s ease-in-out infinite}
  @keyframes noise{0%{opacity:.28}2%,6%{opacity:.93}18%,97%{opacity:0}100%{opacity:.28}}
  @keyframes sweep{0%,16%{opacity:0;transform:translateX(0)}17%{opacity:.9}31%{opacity:.85;transform:translateX(1020px)}32%,100%{opacity:0;transform:translateX(1020px)}}`);
  add(
    group(
      text(l, 337, cfg.role, 28, c.fg, 'start', span) +
        icon('pin', l, 355, 23, c.s[4]) +
        text(l + 33, 374, cfg.location, 21, c.sub),
      fx(12, 'rise'),
    ),
  );
  return svg();
}
export function about(c) {
  const { heading, text, add, fx, svg } = frame(
    1280,
    113 + cfg.about.length * 57,
    c,
    'About ' + cfg.fullName,
  );
  heading('branch', 'git log --graph');
  cfg.about.forEach(({ message, date }, i) => {
    const y = 113 + i * 57,
      hash = createHash('sha256').update(message).digest('hex').slice(0, 7);
    if (i < cfg.about.length - 1) add(box(48, y - 8, 4, 58, c.s[2], 1, fx(3 + i * 4, 'draw')));
    add(
      group(
        box(41, y - 16, 18, 18, i ? c.s[2] : c.s[4], 4) +
          text(81, y, hash, 21, c.s[4]) +
          text(202, y, message, 22, c.fg, 'start', i ? 880 : 717) +
          (i ? '' : text(938, y, '(HEAD -> main)', 19, c.s[4])) +
          text(1246, y, date, 20, c.sub, 'end', 175),
        fx(2 + i * 4, 'rise'),
      ),
    );
  });
  return svg();
}
export function stack(c) {
  const { heading, text, add, fx, svg } = frame(
    1280,
    102 + Math.ceil(cfg.stack.length / 8) * 153,
    c,
    'Tools and technologies',
  );
  heading('stack', 'Tech stack');
  cfg.stack.forEach(([label, logo], i) => {
    const x = 34 + (i % 8) * 153,
      y = 80 + Math.floor(i / 8) * 153;
    add(
      group(
        box(x, y, 141, 141, c.s[0], 16) +
          icon(logo, x + 46, y + 25, 49, c.s[4]) +
          text(x + 70.5, y + 111, label, 20, c.fg, 'middle', 128),
        fx(1 + i * 1.2, 'flip'),
      ),
    );
  });
  return svg();
}
const num = (n) => n.toLocaleString('en-US');
export function stats(c, data) {
  const { heading, text, add, fx, svg } = frame(630, 438, c, 'GitHub activity');
  heading('chart', 'Activity', '', data.sample);
  const metrics = ['commits', 'prs', 'issues', 'stars', 'repos'],
    max = Math.max(1, ...metrics.map((k) => data[k]));
  const labels = ['Commits', 'PRs', 'Issues', 'Stars', 'Repos'];
  metrics.forEach((key, i) => {
    const x = 83 + 116 * i,
      v = data[key],
      h = v ? Math.max(1, Math.round((10 * Math.log1p(v)) / Math.log1p(max))) : 0;
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 4; k++) {
        const xx = x - 33 + k * 17,
          yy = 298 - j * 18;
        if (j < h) add(box(xx, yy, 14, 14, c.s[0], 3));
        if (j < h)
          add(
            box(
              xx,
              yy,
              14,
              14,
              c.s[j === h - 1 ? 4 : Math.min(3, 1 + Math.ceil(((j + 1) / h) * 2))],
              3,
              fx(i * 1.9 + j * 1.15 + k * 0.2, 'drop'),
            ),
          );
      }
    add(
      group(
        text(x, 303 - h * 18, num(v), 26, c.fg, 'middle', 106) + text(x, 350, labels[i], 20, c.sub, 'middle'),
        fx(11 + i * 2, 'rise'),
      ),
    );
  });
  add(
    group(
      path('M32 374H598', c.line, 1.5) +
        text(32, 410, '365d activity · log scale', 16, c.sub) +
        text(598, 410, num(data.followers) + ' followers', 17, c.fg, 'end', 205),
      fx(3, 'rise'),
    ),
  );
  return svg();
}
export function languages(c, data) {
  const { heading, text, add, fx, svg } = frame(630, 438, c, 'Language share by code bytes');
  heading('code', 'Languages', '', data.sample);
  const rows = percentages(data.languages),
    fills = rows.flatMap(({ value }, i) => Array(value).fill(c.langs[i]));
  for (let i = 0; i < 100; i++) {
    const x = 34 + (i % 10) * 28,
      y = 89 + Math.floor(i / 10) * 28;
    add(box(x, y, 23, 23, c.s[0], 4));
    if (fills[i]) add(box(x, y, 23, 23, fills[i], 4, fx(2 + i * 0.2)));
  }
  rows.forEach(({ name, value }, i) => {
    const y = 232 - (rows.length - 1) * 22 + i * 44;
    add(
      group(
        box(338, y - 15, 15, 15, c.langs[i], 3) +
          text(367, y, name, 20, c.fg, 'start', 157) +
          text(597, y, value ? value + '%' : '<1%', 20, c.sub, 'end'),
        fx(3 + i * 3, 'rise'),
      ),
    );
  });
  if (!rows.length) add(text(337, 226, 'No language data', 19, c.sub));
  add(group(text(34, 409, '1 square = 1% of code by size', 17, c.sub), fx(4, 'rise')));
  return svg();
}
export function streak(c, data) {
  const { heading, text, add, fx, svg, motion } = frame(
    1280,
    335,
    c,
    '365 days of contributions and streaks',
  );
  const { days } = data,
    { current, longest, total } = streaks(days);
  heading('calendar', 'Contribution streak', '', data.sample);
  const offset = new Date(days[0].date).getUTCDay(),
    cols = Math.ceil((offset + days.length) / 7);
  const pitch = Math.min(15.7, 833 / cols),
    ox = 85,
    oy = 133,
    max = Math.max(1, ...days.map((d) => d.count));
  const history = new Map(longest.map((date, i) => [date, i]));
  let monthX = -100;
  days.forEach(({ date, count }, i) => {
    const col = Math.floor((i + offset) / 7),
      x = ox + col * pitch,
      y = oy + ((i + offset) % 7) * pitch;
    if (date.endsWith('-01') && x - monthX > 55 && col < cols - 2) {
      add(text(x, 112, pretty(date).split(' ')[0], 16, c.sub));
      monthX = x;
    }
    const level = count ? Math.min(4, 1 + Math.floor(Math.sqrt(count / max) * 3)) : 0;
    const on = history.has(date);
    add(
      box(
        x,
        y,
        pitch - 2.6,
        pitch - 2.6,
        c.s[on ? Math.min(level, 2) : level],
        2.5,
        fx(1 + col * 0.19 + (i % 7) * 0.35),
      ),
    );
    if (on) {
      const step = 15 + Math.round((17 * history.get(date)) / Math.max(1, longest.length - 1));
      add(box(x, y, pitch - 2.6, pitch - 2.6, c.s[4], 2.5, fx(step)));
    }
  });
  ['Mon', 'Wed', 'Fri'].forEach((s, i) => add(text(32, oy + (i * 2 + 1) * pitch + 12, s, 16, c.sub)));
  const range = (a) =>
    !a.length ? 'No active days' : pretty(a[0]) + (a.length > 1 ? ' – ' + pretty(a.at(-1)) : '');
  add(
    group(
      text(33, 293, pretty(days[0].date, true) + ' – ' + pretty(days.at(-1).date, true), 18, c.sub) +
        text(705, 293, 'Less', 15, c.sub, 'end') +
        c.s.map((v, i) => box(720 + 22 * i, 278, 17, 17, v, 3)).join('') +
        text(837, 293, 'More', 15, c.sub),
      fx(2, 'rise'),
    ),
  );
  add(path('M951 77V303', c.line, 2));
  const info = [
    ['Contributions', num(total), 'Past 365 days'],
    ['Current', current.length + 'd', range(current)],
    ['Longest', longest.length + 'd', range(longest)],
  ];
  info.forEach(([label, n, note], i) => {
    const y = 101 + i * 80;
    add(
      group(
        text(982, y, label, 19, c.fg) +
          text(1244, y, n, 27, c.s[4], 'end', 104) +
          text(982, y + 28, note, 17, c.sub),
        fx(i * 6 + 3, 'rise'),
      ),
    );
  });
  return svg();
}
export function projectHeading(c) {
  const { heading, svg } = frame(1280, 80, c, 'Selected projects');
  heading('grid', 'Selected projects', 'github.com/' + cfg.username);
  return svg();
}
export function project(c, p) {
  const { add, text, fx, svg } = frame(630, 256, c, p.repo + ' · ' + p.description);
  const lines = wrap(p.repo, 32),
    desc = wrap(p.description, 46);
  if (lines.length > 2 || desc.length > 3) throw Error('Shorten project text: ' + p.repo);
  add(
    group(
      icon('repo', 26, 26, 26, c.s[4]) +
        icon('arrow', 576, 28, 23, c.sub) +
        lines.map((s, i) => text(65, 48 + i * 29, s, 25, c.fg, 'start', 496)).join(''),
      fx(1, 'rise'),
    ),
  );
  const yy = lines.length === 1 ? 101 : 115;
  add(group(desc.map((s, i) => text(30, yy + i * 27, s, 20, c.sub, 'start', 568)).join(''), fx(5, 'rise')));
  add(
    group(`<circle cx="38" cy="216" r="8" fill="${p.color}"/>` + text(57, 223, p.language, 19, c.fg), fx(8)),
  );
  let x = 601;
  [...p.tags].reverse().forEach((name, i) => {
    const w = 26 + name.length * 10.8;
    x -= w;
    add(
      group(
        box(x, 197, w, 37, c.s[0], 9) + text(x + w / 2, 222, name, 18, c.s[4], 'middle'),
        fx(12 - i * 2, 'flip'),
      ),
    );
    x -= 10;
  });
  return svg();
}
export function button(c, [name, , logo]) {
  const { add, text, fx, svg } = frame(298, 90, c, name);
  add(
    group(
      icon(logo, 23, 28, 34, c.s[4]) + text(74, 54, name, 25, c.fg) + icon('arrow', 251, 34, 21, c.sub),
      fx(3, 'flip'),
    ),
  );
  return svg();
}
export function footer(c) {
  const { add, text, fx, svg } = frame(1280, 130, c, 'git push origin main · Everything up-to-date');
  add(group(icon('prompt', 32, 21, 29, c.s[4]) + text(79, 47, 'git push origin main', 23), fx(0, 'rise')));
  for (let i = 0; i < 61; i++) {
    const x = 33 + i * 20;
    add(box(x, 78, 15, 15, c.s[0], 3) + box(x, 78, 15, 15, c.s[4], 3, fx(2 + i * 0.31)));
  }
  add(group(text(1244, 47, 'Everything up-to-date', 22, c.sub, 'end'), fx(23, 'rise')));
  return svg();
}
