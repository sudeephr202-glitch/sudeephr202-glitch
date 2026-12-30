import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
const here = new URL('../', import.meta.url);
export async function buildPreview() {
  let md = await readFile(new URL('README.md', here), 'utf8');
  const cards = await Promise.all(
    [
      ...md.matchAll(
        /<picture>.*?<img src="profile\/cards\/(.*?)-light.svg" width="(.*?)" alt="(.*?)"><\/picture>/g,
      ),
    ].map(async ([all, key, width, alt]) => {
      const svg = await Promise.all(
        ['dark', 'light'].map((t) =>
          readFile(new URL('profile/cards/' + key + '-' + t + '.svg', here), 'base64'),
        ),
      );
      return [
        all,
        svg
          .map(
            (s, i) =>
              `<img class="${i ? 'light' : 'dark'}" width="${width}" src="data:image/svg+xml;base64,${s}" alt="${alt}">`,
          )
          .join(''),
      ];
    }),
  );
  for (const [old, replacement] of cards) md = md.replace(old, replacement);
  const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GitHub profile · Local preview</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d1117;color:#f0f6fc;font:14px system-ui,sans-serif}
header{display:flex;justify-content:space-between;align-items:center;gap:14px;max-width:936px;margin:auto;padding:18px 20px}
header span{display:inline-flex;gap:3px;border:1px solid #53606d;border-radius:10px;padding:3px}
input{position:absolute;left:-10000px}label{cursor:pointer;padding:7px 16px;border-radius:7px}
#light:checked~header [for=light],#dark:checked~header [for=dark]{background:#c22530;color:white}
input:focus-visible~header span{outline:2px solid #ef5d63;outline-offset:3px}
main{max-width:936px;margin:0 auto 42px;padding:19px;border-radius:9px;border:1px solid #30363d}p{margin:0 0 12px;line-height:0;white-space:nowrap;font-size:0}p:last-child{margin:0}
img{vertical-align:middle;height:auto}a{display:contents}p:has(a:nth-of-type(4)){display:flex;justify-content:space-between}p:has(a:nth-of-type(2)):not(:has(a:nth-of-type(4))){display:flex;justify-content:space-between}
main div[align=center]{margin-bottom:16px}main div a{display:inline;color:#58a6ff}#light:checked~main div a{color:#0969da}
p>img[width='49%']:first-of-type,p>img[width='49%']:nth-of-type(2){margin-right:2%}
#dark:checked~main .light,#light:checked~main .dark{display:none}
body:has(#light:checked){color:#1f2328;background:white}#light:checked~main{border-color:#d1d9e0}
@media(max-width:640px){header{font-size:12px;padding:10px 8px}label{padding:6px 10px}main{border:0;padding:6px}p{margin-bottom:5px}}
</style>
<input name="mode" type="radio" id="dark" checked><input name="mode" type="radio" id="light">
<header><strong>README.md &nbsp; / &nbsp; Preview</strong><span><label for="dark">Dark</label><label for="light">Light</label></span></header>
<main>${md}</main>
</html>`;
  await writeFile(new URL('preview.html', here), html);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173);
  createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (!['/', '/index.html', '/preview.html'].includes(path)) {
      res.writeHead(404);
      res.end();
      return;
    }
    try {
      const page = await readFile(new URL(path === '/preview.html' ? 'preview.html' : 'index.html', here));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(page);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Run npm run render to build the previews.');
    }
  }).listen(port, '127.0.0.1', () => console.log('Local preview at http://127.0.0.1:' + port + '/'));
}
