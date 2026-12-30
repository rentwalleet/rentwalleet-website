import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sites = {
  walleet: { origin: 'https://www.rentwalleet.com', routes: ['/', '/terms/', '/privacy/'] },
  imdaeli: { origin: 'https://imdaeli.rentwalleet.com', routes: ['/', '/faq/', '/usermanual/'] },
  sikbujang: { origin: 'https://sikbujang.rentwalleet.com', routes: ['/', '/faq/'] },
};
const byOrigin = new Map(Object.entries(sites).map(([brand, site]) => [site.origin, brand]));
const output = brand => path.join(root, 'dist', brand);
function htmlPath(route) { return route === '/' ? 'index.html' : route.slice(1) + 'index.html'; }

for (const brand of Object.keys(sites)) execFileSync(process.execPath, ['scripts/build-pages.mjs', brand], { cwd: root, stdio: 'inherit' });
let checkedLinks = 0;
async function checkLink(value, sourceUrl) {
  if (!value || value === '#' || /^(?:data:|mailto:|tel:|javascript:)/i.test(value)) return;
  const url = new URL(value.replaceAll('&amp;', '&'), sourceUrl);
  const brand = byOrigin.get(url.origin);
  if (!brand) {
    assert.notEqual(url.hostname, 'rentwalleet.com', 'Legacy same-site URL in split output: ' + value + ' from ' + sourceUrl);
    return;
  }
  let file = path.resolve(output(brand), '.' + decodeURIComponent(url.pathname));
  assert(file === output(brand) || file.startsWith(output(brand) + path.sep), 'Path traversal: ' + url);
  let info = await stat(file).catch(() => null);
  if (info?.isDirectory()) file = path.join(file, 'index.html');
  else if (!info && !path.extname(file)) file += '.html';
  info = await stat(file).catch(() => null);
  assert(info?.isFile(), 'Missing target: ' + url + ' from ' + sourceUrl);
  if (url.hash && file.endsWith('.html')) {
    const html = await readFile(file, 'utf8');
    assert([...html.matchAll(/\bid=(["'])(.*?)\1/g)].some(m => m[2] === decodeURIComponent(url.hash.slice(1))),
      'Missing anchor: ' + url + ' from ' + sourceUrl);
  }
  if (url.searchParams.has('v') && /\.(js|css)$/.test(file)) {
    const hash = createHash('sha256').update(await readFile(file)).digest('hex').slice(0, 12);
    assert.equal(url.searchParams.get('v'), hash, 'Incorrect resource version: ' + url);
  }
  checkedLinks++;
}

for (const [brand, site] of Object.entries(sites)) {
  const dir = output(brand);
  const files = await readdir(dir, { recursive: true });
  const expectedHtml = [...site.routes.map(htmlPath), '404.html'].sort();
  assert.deepEqual(files.filter(file => file.endsWith('.html')).sort(), expectedHtml, 'Unexpected HTML routes: ' + brand);
  const headers = await readFile(path.join(dir, '_headers'), 'utf8');
  assert(headers.includes("default-src 'self'") && headers.includes("frame-ancestors 'none'") && headers.includes("form-action 'none'"), 'Security policy weakened');
  const hashes = new Set();
  for (const file of expectedHtml) {
    const route = file === '404.html' ? '/404.html' : site.routes.find(route => htmlPath(route) === file);
    const sourceUrl = site.origin + route;
    const html = await readFile(path.join(dir, file), 'utf8');
    if (file === '404.html') assert(html.includes('content="noindex"'));
    else {
      assert.equal([...html.matchAll(/<h1\b/g)].length, 1, 'Expected one H1: ' + sourceUrl);
      assert(html.includes('rel="canonical" href="' + sourceUrl + '"'), 'Incorrect canonical: ' + sourceUrl);
      assert(html.includes('href="' + (brand === 'walleet' ? '/' : sites.walleet.origin + '/') + '" aria-label="월리트 홈"'), 'Incorrect corporate home link');
    }
    assert(html.includes('id="inquiry-dialog"'), 'Shared inquiry popup missing');
    const values = [...html.matchAll(/\b(?:href|src|poster|data-src|data-fallback-src)\s*=\s*(["'])(.*?)\1/gi)].map(m => m[2]);
    values.push(...[...html.matchAll(/\bcontent\s*=\s*(["'])(https?:\/\/[^"']+)\1/gi)].map(m => m[2]));
    for (const value of values) await checkLink(value, sourceUrl);
    for (const match of html.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      JSON.parse(match[1]);
      hashes.add("'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'");
    }
    for (const match of html.matchAll(/\b(?:src|data-src|data-fallback-src|poster)\s*=\s*["'](\/assets\/[^"']+)/gi)) {
      const asset = match[1].split(/[?#]/)[0];
      assert.deepEqual(await readFile(path.join(dir, asset.slice(1))), await readFile(path.join(root, 'public', asset.slice(1))), 'Asset changed: ' + asset);
    }
  }
  for (const file of files.filter(file => file.endsWith('.css'))) {
    const css = await readFile(path.join(dir, file), 'utf8');
    for (const match of css.matchAll(/url\(\s*(?:(["'])(.*?)\1|([^)'"]+))\s*\)/gi))
      await checkLink((match[2] ?? match[3]).trim(), site.origin + '/' + file);
  }
  assert.deepEqual([...headers.matchAll(/'sha256-[^']*'/g)].map(m => m[0]).sort(), [...hashes].sort(), 'CSP inline hashes differ: ' + brand);
  const sitemap = await readFile(path.join(dir, 'sitemap.xml'), 'utf8');
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), site.routes.map(route => site.origin + route));
  assert((await readFile(path.join(dir, 'robots.txt'), 'utf8')).includes('Sitemap: ' + site.origin + '/sitemap.xml'));
  assert(files.includes('assets/Pretendard-LICENSE.txt'), 'Font license missing');
  assert.equal(files.includes('_redirects'), brand === 'walleet', 'Unexpected redirect file');
  if (brand === 'walleet') {
    const lines = (await readFile(path.join(dir, '_redirects'), 'utf8')).trim().split('\n').filter(line => !line.startsWith('#'));
    const seen = new Set();
    for (const line of lines) {
      const [from, to, code] = line.split(' ');
      assert(!seen.has(from), 'Duplicate redirect: ' + from);
      seen.add(from);
      assert.equal(code, '301');
      assert.notEqual(new URL(to).origin, site.origin);
      await checkLink(to, site.origin);
    }
    for (const route of ['/imdaeli', '/faq/', '/usermanual/', '/sikbujang/', '/sikbujang/faq/'])
      assert(seen.has(route), 'Missing migration redirect: ' + route);
  }
  console.log('PASS: ' + brand + ' — routes, SEO, assets, links, CSP and redirects');
}
console.log('PASS: ' + checkedLinks + ' internal links and resource references across 3 builds.');
