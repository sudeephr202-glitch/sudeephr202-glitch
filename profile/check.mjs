import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { SaxesParser } from 'saxes';
import { config } from './model.mjs';
const dir = new URL('cards/', import.meta.url);
const files = (await readdir(dir)).filter((s) => s.endsWith('.svg'));
assert.equal(files.length, 32);
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
assert.equal((readme.match(/<picture>/g) || []).length, 16);
assert.equal((readme.match(/<img [^>]+alt="[^"]+"/g) || []).length, 16);
assert.equal((readme.match(/<a href=/g) || []).length, 9);
const portfolioUrl = `https://${config.username}.github.io/${config.username}/`;
assert(readme.includes(`href="${portfolioUrl}"`));
assert.equal((readme.match(/prefers-color-scheme: dark/g) || []).length, 16);
assert.equal((readme.match(/prefers-color-scheme: light/g) || []).length, 16);
for (const url of [...config.projects.map((p) => p.url), ...config.links.map((l) => l[1])]) {
  assert(readme.includes(url.replaceAll('&', '&amp;')));
}
const samples = readme.includes('Sample data.');
for (const file of files) {
  const xml = await readFile(new URL(file, dir), 'utf8');
  const parser = new SaxesParser({ xmlns: true });
  let root = null,
    rects = 0;
  parser.on('opentag', (e) => {
    if (!root) root = e;
    if (e.name === 'rect') rects++;
    assert(
      !['script', 'foreignObject', 'image', 'a', 'animate', 'set', 'animateTransform'].includes(e.name),
      file,
    );
    for (const attr of Object.values(e.attributes)) assert(!/^on|href$/i.test(attr.name), file);
  });
  parser.write(xml).close();
  assert.equal(root.name, 'svg');
  assert.equal(root.uri, 'http://www.w3.org/2000/svg');
  assert.equal(
    root.attributes.width.value,
    /^(project-\d|stats|languages)/.test(file) ? '630' : file.startsWith('link-') ? '298' : '1280',
  );
  if (file.startsWith('header-')) {
    assert(rects >= 1600);
    assert.equal(root.attributes.height.value, '420');
  }
  assert(readme.includes('profile/cards/' + file), file);
  assert(
    !/undefined|NaN|:hover|@import|javascript:|url\((?!#|data:font)/i.test(xml.replace(/base64,[^)]*/g, '')),
    file,
  );
  assert(
    xml.includes('prefers-reduced-motion:reduce') && xml.includes('@keyframes') && xml.includes('12s'),
    file,
  );
  assert.equal(xml.includes('Sample data'), samples && /^(stats|streak|languages)-/.test(file), file);
  const encoded = xml.match(/font\/woff2;base64,([A-Za-z0-9+/=]+)/)?.[1];
  assert(encoded && Buffer.from(encoded, 'base64').subarray(0, 4).toString() === 'wOF2', file);
}
console.log('All 32 SVGs passed XML, animation, font, label and README checks.');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
assert(html.includes(`href="${portfolioUrl}"`));
const payload = JSON.parse(html.match(/<script type="application\/json" id="payload">([^<]+)<\/script>/)[1]);
assert.equal(payload.pixels.length, 1600);
assert.equal(payload.days.length, 365);
assert.equal(new Set(payload.days.map((day) => day.date)).size, 365);
assert(payload.days.every(({ count }) => Number.isSafeInteger(count) && count >= 0));
assert.equal(html.includes('<span class="sample">Sample data</span>'), samples);
assert.equal(html.match(/<canvas data-art=/g)?.length, 4);
assert.equal(html.match(/<dialog id="project/g)?.length, 4);
assert.equal(html.match(/src="data:image\/svg\+xml;base64,/g)?.length, 32);
assert.equal(html.match(/data-mode="/g)?.length, 3);
assert(!/<(?:script|img|iframe)[^>]*\ssrc="(?!data:)|@import\s|url\(https?:/i.test(html));
for (const project of config.projects) {
  assert(html.includes(project.url.replaceAll('&', '&amp;')));
  assert(['signal', 'route', 'leaf', 'bars'].includes(project.art));
}
const source = await readFile(new URL('client.js', import.meta.url), 'utf8');
assert(html.includes(source));
console.log('Portfolio passed checks for embedded cards, portrait, artwork, calendar and offline resources.');
