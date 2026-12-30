import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { config as cfg, streaks, percentages, pretty } from './model.mjs';
import { icon as logo, esc as e } from './draw.mjs';
const require = createRequire(import.meta.url);
const load = (name, enc = 'utf8') => readFile(new URL(name, import.meta.url), enc);
const fonts = async () =>
  (
    await Promise.all(
      [
        [
          'Display',
          '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
          '300 700',
        ],
        ['Body', '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', '100 1000'],
        ['Mono', '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2', '600'],
      ].map(
        async ([face, path, weight]) =>
          `@font-face{font-family:${face};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${await readFile(require.resolve(path), 'base64')}) format('woff2')}`,
      ),
    )
  ).join('\n');
const paths = {
  sun: 'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon: 'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z',
  menu: 'M3 7h18M3 16h18',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8z',
  copy: 'M8 8h13v13H8zM3 15V3h12',
  check: 'M4 13l5 5 11-12',
  mail: 'M2 5h20v14H2zM3 6l9 7 9-7',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  book: 'M2 4h7l3 2 3-2h7v15h-7l-3 2-3-2H2zM12 6v15',
  location: 'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  type: 'M4 8V5h16v3M12 5v15M8 20h8',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
  refresh: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  plus: 'M4 12h16M12 4v16',
};
const ic = (key, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">${paths[key] ? `<path d="${paths[key]}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : logo(key, 0, 0, 24, 'currentColor')}</svg>`;
const link = (href, content, cls = '') =>
  `<a class="${cls}" href="${e(href)}" target="_blank" rel="noopener noreferrer">${content}</a>`;
const mark = `<svg class="mark" width="33" height="35" viewBox="0 0 35 35" aria-hidden="true" fill="currentColor">${['01111', '11000', '01110', '00011', '11110'].flatMap((row, y) => [...row].map((v, x) => (v === '1' ? `<rect x="${7 * x}" y="${7 * y}" width="6" height="6" rx="1.25"/>` : ''))).join('')}</svg>`;
const lnk = Object.fromEntries(cfg.links.map(([key, href]) => [key, href]));
const mail = lnk.Email.replace(/^mailto:/, '');
const heading = (s, extra = '') => `<div class="section-head"><h2>${s}</h2>${extra}</div>`;
const tag = (s) => `<span class="tag">${e(s)}</span>`;
const tags = (p) => `<div class="tags">${[p.language, ...p.tags].map(tag).join('')}</div>`;
const project = (p, n) => `<article class="project reveal">
<button type="button" class="inspect" data-open="project${n}" aria-label="Read about ${e(p.title)}">
<span class="art ${e(p.art)}"><canvas data-art="${e(p.art)}" aria-hidden="true"></canvas><span class="artLabel">${e(p.category)}</span></span>
<span class="projectTitle">${e(p.title)} ${ic('plus', 22)}</span></button>
<p>${e(p.description)}</p>
<div class="projectFooter">${tags(p)}${link(p.url, ic('siGithub', 18) + ' Source', 'source')}</div>
</article>`;
const close = `<button type="button" class="tool close" aria-label="Close">${ic('close')}</button>`;
const detail = (p, n) => `<dialog id="project${n}" aria-labelledby="label${n}"><div class="inside">${close}
<div class="eyebrow">${e(p.category)}</div><h2 id="label${n}">${e(p.title)}</h2>
<p>${e(p.detail)}</p>${tags(p)}
${link(p.url, ic('siGithub') + ' Open repository', 'btn primary')}</div></dialog>`;
const socials = cfg.links
  .filter(([key]) => key !== 'Email')
  .map(([key, url, ico]) => link(url, ic(ico, 19) + e(key), 'social'))
  .join('');
const nav = ['Home', 'Projects', 'About', 'Activity']
  .map((key) => `<a href="#${key.toLowerCase()}">${key}</a>`)
  .join('');
const contact = `<a class="email" href="${e(lnk.Email)}">${e(mail)}</a><button type="button" class="tool copy" aria-label="Copy email address" title="Copy email address">${ic('copy')}</button>`;
function activity(data) {
  const { longest, current, total } = streaks(data.days);
  const ranges = (d) => (d.length ? pretty(d[0]) + ' – ' + pretty(d.at(-1)) : 'No active days');
  const from = pretty(data.days[0].date, true),
    to = pretty(data.days.at(-1).date, true);
  const colors = ['#fc5c56', '#b07aff', '#f29645', '#47caba', '#709cff', '#a6a6b0'];
  const rows = percentages(data.languages);
  const counts = [
    ['Commits', data.commits],
    ['PRs', data.prs],
    ['Issues', data.issues],
    ['Stars', data.stars],
    ['Repos', data.repos],
  ];
  const peak = Math.log1p(Math.max(1, ...counts.map((p) => p[1])));
  const metrics = counts
    .map(([label, v], i) => {
      const h = v ? Math.max(1, Math.round((10 * Math.log1p(v)) / peak)) : 0;
      return `<div class="metric"><strong>${v.toLocaleString('en-US')}</strong><div class="tower">${Array.from({ length: h * 4 }, (_, k) => `<i style="--k:${Math.floor(k / 4) + i};--j:${(k + 1) / (h * 4)}"></i>`).join('')}</div><span>${label}</span></div>`;
    })
    .join('');
  return `<section class="shell section" id="activity">
  ${heading('GitHub activity', `<button class="btn fine" data-open="readme">${ic('book', 18)} View README</button>`)}
  <div class="period">${data.sample ? '<span class="sample">Sample data</span>' : ''}<span>${from} – ${to}</span></div>
  <div class="history panel reveal">
  <div class="totals"><div><strong>${total.toLocaleString('en-US')}</strong><span>Contributions</span></div>
  <div><strong>${current.length}d</strong><span>Current streak</span><small>${ranges(current)}</small></div>
  <div><strong>${longest.length}d</strong><span>Longest streak</span><small>${ranges(longest)}</small></div></div>
  <div id="chartScroll"><div id="year" aria-label="Contribution calendar, use the arrow keys to explore dates" role="group"></div></div>
  <div class="legend"><output id="dayTip">Explore a square to see the date and count.</output><div>Less<i></i><i></i><i></i><i></i><i></i>More</div></div></div>
  <div class="activity-pair">
  <div class="panel reveal"><h3>Activity breakdown</h3><div class="metrics">${metrics}</div><div class="footnote">Log scale · ${data.followers} followers</div></div>
  <div class="panel reveal"><h3>Code by language</h3><div class="codebody"><div class="squares">${rows.flatMap((l, i) => Array.from({ length: l.value }, () => `<i style="--color:${colors[i]}"></i>`)).join('')}</div><ul>${rows.map(({ name, value }, i) => `<li><i style="--color:${colors[i]}"></i>${e(name)}<b>${value || '&lt;1'}%</b></li>`).join('') || '<li>No code data</li>'}</ul></div><div class="footnote">Each square represents 1% of code by size.</div></div>
  </div></section>`;
}
export async function website(data) {
  const face = sharp(fileURLToPath(new URL(cfg.portrait.file, import.meta.url)))
    .rotate()
    .flatten({ background: '#fff' });
  if (cfg.portrait.crop) face.extract(cfg.portrait.crop);
  const pixels = Array.from(await face.resize(40, 40, { fit: 'cover' }).greyscale().raw().toBuffer());
  const { longest } = streaks(data.days);
  const pack = JSON.stringify({
    pixels,
    cut: cfg.portrait.emptyAbove,
    tz: cfg.portfolio.timezone,
    days: data.days,
    longest,
  }).replaceAll('<', '\\u003c');
  const [type, styles, client, preview] = await Promise.all([
    fonts(),
    load('portfolio.css'),
    load('client.js'),
    load('../preview.html'),
  ]);
  const readme = preview.match(/<main>([\s\S]*?)<\/main>/)[1];
  const licenses = await Promise.all(
    ['JetBrains-Mono', 'Space-Grotesk', 'DM-Sans'].map((name) => load(name + '-OFL.txt')),
  );
  const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>${e(cfg.fullName)} — ${e(cfg.portfolio.focus)}</title>
<meta name="description" content="${e(cfg.portfolio.intro)}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor', '#ff5548'))}">
<style>${type}${styles}</style></head>
<body>
<a class="skip" href="#projects">Skip to projects</a>
<header><div class="shell bar">
<a href="#home" class="brand" aria-label="${e(cfg.fullName)} home">${mark}<span>${e(cfg.fullName)}</span></a>
<nav id="nav" aria-label="Main">${nav}</nav>
<div class="tools">
<button class="tool theme" aria-label="Switch to light theme" title="Switch theme">${ic('sun', 21)}${ic('moon', 21)}</button>
${link(lnk.GitHub, ic('siGithub', 19) + 'GitHub', 'btn fine git')}
<button class="tool mobile" aria-label="Menu" aria-expanded="false" aria-controls="nav">${ic('menu', 24)}${ic('close', 24)}</button>
</div></div></header>
<main>
<section class="shell hero" id="home">
<div class="heroCopy">
<div class="where">${ic('location', 17)}${e(cfg.location)} <span class="separator"></span><time id="clock">IST</time></div>
<h1>${e(cfg.fullName)}<span class="periodDot" aria-hidden="true"></span></h1>
<p>${e(cfg.portfolio.intro).replace('AI &amp; Data Science', '<b>AI &amp; Data Science</b>').replace('cybersecurity', '<b>cybersecurity</b>')}</p>
<div class="actions"><a class="btn primary" href="#projects">${ic('grid', 17)} View projects</a><button class="btn fine" data-open="contact">${ic('mail', 19)} Get in touch</button></div>
</div>
<div class="visual"><div class="picture">
<canvas id="face" role="img" aria-label="Interactive pixel portrait of ${e(cfg.fullName)}"></canvas>
<div class="corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
</div>
<div class="faceControls"><div class="modes" role="group" aria-label="Portrait style">
<button aria-pressed="true" data-mode="0">Pixels</button><button aria-pressed="false" data-mode="1">Dots</button><button aria-pressed="false" data-mode="2">ASCII</button></div>
<button class="tool again" aria-label="Replay portrait" title="Replay portrait">${ic('refresh', 17)}</button>
<button class="tool motion" aria-label="Pause animations" title="Pause animations">${ic('pause', 17)}${ic('play', 17)}</button></div>
</div></section>
<section class="shell section" id="projects">
${heading('Selected projects', `<div class="views" role="group" aria-label="Project layout"><button aria-label="Grid view" title="Grid" aria-pressed="true" data-view="grid">${ic('grid', 18)}</button><button aria-label="List view" title="List" aria-pressed="false" data-view="list">${ic('list', 19)}</button></div>`)}
<div class="works">${cfg.projects.map(project).join('')}</div></section>
<section id="about" class="shell section">
${heading('About me')}
<div class="aboutGrid">
<div class="log reveal"><h3>${ic('branch', 21)} git log --graph</h3>
${cfg.about.map((v, i) => `<div class="entry"><small>${e(v.date)}${i ? '' : ' · HEAD'}</small><p>${e(v.message)}</p></div>`).join('')}</div>
<div class="stack reveal"><h3>Tech stack</h3><div class="tech">${cfg.stack.map(([name, br], i) => `<div style="--i:${i}">${ic(br, 31)}<span>${e(name)}</span></div>`).join('')}</div></div></div>
</section>
${activity(data)}
</main>
<footer class="shell section">
<div class="bottom"><div><h2>Get in touch<span class="periodDot"></span></h2><div class="address">${contact}</div></div><div class="socials">${socials}</div></div>
<div class="signature"><div>${mark}<b>${e(cfg.fullName)}</b></div><a href="#home">Back to top</a></div>
</footer>
${cfg.projects.map(detail).join('')}
<dialog id="contact" aria-labelledby="hello"><div class="inside">${close}<h2 id="hello">Get in touch</h2><p>${e(cfg.portfolio.contact)}</p><div class="address">${contact}</div><div class="socials">${socials}</div><output aria-live="polite"></output></div></dialog>
<dialog id="readme" aria-label="GitHub README preview"><div class="readerbar"><b>README.md</b>${close}</div><div class="reader"><template id="readSource">${readme}</template></div></dialog>
<output id="toast" aria-live="polite"></output>
<script type="application/json" id="payload">${pack}</script>
<script>${client}</script>
<template id="font-licenses"><pre>${e(licenses.join('\n'))}</pre></template>
</body></html>`;
  await writeFile(new URL('../index.html', import.meta.url), html);
}
