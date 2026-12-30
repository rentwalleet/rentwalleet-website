import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'public');
const legacyOrigin = 'https://rentwalleet.com';
const brands = {
  walleet: {
    label: '월리트',
    origin: 'https://www.rentwalleet.com',
    pages: { 'index.html': 'index.html', 'terms/index.html': 'terms/index.html', 'privacy/index.html': 'privacy/index.html' },
  },
  imdaeli: {
    label: '임대리',
    origin: 'https://imdaeli.rentwalleet.com',
    pages: { 'imdaeli.html': 'index.html', 'faq/index.html': 'faq/index.html', 'usermanual/index.html': 'usermanual/index.html' },
  },
  sikbujang: {
    label: '식부장',
    origin: 'https://sikbujang.rentwalleet.com',
    pages: { 'sikbujang/index.html': 'index.html', 'sikbujang/faq/index.html': 'faq/index.html' },
  },
};

const brand = process.argv[2];
if (!Object.hasOwn(brands, brand) || process.argv.length !== 3) {
  console.error('Usage: node scripts/build-pages.mjs <walleet|imdaeli|sikbujang>');
  process.exit(1);
}
const site = brands[brand];
const output = path.join(root, 'dist', brand);
const routes = new Map();
function route(owner, destination, ...aliases) {
  for (const alias of aliases) {
    if (routes.has(alias)) throw new Error('Duplicate legacy route: ' + alias);
    routes.set(alias, { owner, destination });
  }
}
route('walleet', '/', '/', '/index.html');
route('walleet', '/terms/', '/terms', '/terms/', '/terms/index.html');
route('walleet', '/privacy/', '/privacy', '/privacy/', '/privacy/index.html');
route('imdaeli', '/', '/imdaeli', '/imdaeli/', '/imdaeli.html', '/imdaeli/index.html');
route('imdaeli', '/faq/', '/faq', '/faq/', '/faq/index.html', '/imdaeli/faq', '/imdaeli/faq/', '/imdaeli/faq/index.html');
route('imdaeli', '/usermanual/', '/usermanual', '/usermanual/', '/usermanual/index.html', '/imdaeli/usermanual', '/imdaeli/usermanual/', '/imdaeli/usermanual/index.html');
route('sikbujang', '/', '/sikbujang', '/sikbujang/', '/sikbujang/index.html');
route('sikbujang', '/faq/', '/sikbujang/faq', '/sikbujang/faq/', '/sikbujang/faq/index.html');

const legacyHosts = new Set(['rentwalleet.com', 'www.rentwalleet.com']);
function mapUrl(value) {
  if (!(value.startsWith('/') && !value.startsWith('//')) && !/^https?:\/\//i.test(value)) return value;
  const url = new URL(value, legacyOrigin);
  if (!legacyHosts.has(url.hostname)) return value;
  const absolute = /^https?:\/\//i.test(value);
  const mapped = routes.get(url.pathname);
  if (mapped) {
    const prefix = absolute || mapped.owner !== brand ? brands[mapped.owner].origin : '';
    return prefix + mapped.destination + url.search + url.hash;
  }
  // Keep shared assets same-origin for CSP and change absolute Open Graph/JSON-LD images.
  if (absolute && url.pathname.startsWith('/assets/')) return site.origin + url.pathname + url.search + url.hash;
  return value;
}

const htmlFiles = new Map();
for (const [from, to] of Object.entries(site.pages)) {
  htmlFiles.set(to, await readFile(path.join(source, from), 'utf8'));
}
let notFound = await readFile(path.join(source, '404.html'), 'utf8');
if (brand !== 'imdaeli') notFound = notFound.replaceAll('임대리', site.label);
notFound = notFound.replace(/(class="button button-dark" href=")\/imdaeli(")/, '$1' + (brand === 'walleet' ? '/' : '/' + brand) + '$2');
htmlFiles.set('404.html', notFound);

function rewriteHtml(html) {
  // Only rewrite known URL attributes, not text, mail, store links, or fragments.
  html = html.replace(/(\b(?:href|content)\s*=\s*")([^"]+)(")/gi,
    (match, before, value, after) => before + mapUrl(value) + after);
  return html.replace(/(<script\b[^>]*\btype="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (match, start, json, end) => {
      const data = JSON.parse(json, (key, value) => typeof value === 'string' ? mapUrl(value) : value);
      return start + JSON.stringify(data) + end;
    });
}
for (const [file, html] of htmlFiles) htmlFiles.set(file, rewriteHtml(html));

// Resolve static same-origin references, including videos loaded via data-src,
// CSS backgrounds/imports, and absolute Open Graph or structured-data images.
function resourcePath(value, from) {
  if (!value || /^(?:#|data:|mailto:|tel:|javascript:)/i.test(value)) return null;
  let url;
  try { url = new URL(value, site.origin + '/' + from); } catch { return null; }
  if (url.origin !== site.origin) return null;
  const file = decodeURIComponent(url.pathname).replace(/^\//, '');
  if (!file || file.endsWith('/') || !path.posix.extname(file) || /\.html?$/i.test(file)) return null;
  if (file.split('/').some(part => part === '..' || part === '.') || file.includes('\\')) throw new Error('Invalid resource: ' + value);
  return file;
}
function references(text, file) {
  let values = [];
  if (file.endsWith('.html')) {
    values = [...text.matchAll(/\b(?:href|src|poster|data-src|data-fallback-src)\s*=\s*(["'])(.*?)\1/gi)].map(m => m[2]);
    values.push(...[...text.matchAll(/\bcontent\s*=\s*(["'])(https?:\/\/[^"']+|\/assets\/[^"']+)\1/gi)].map(m => m[2]));
    for (const match of text.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/gi))
      values.push(...match[2].split(',').map(item => item.trim().split(/\s+/)[0]));
    for (const match of text.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi))
      JSON.parse(match[1], (key, value) => { if (typeof value === 'string' && /^https?:\/\//i.test(value)) values.push(value); return value; });
  } else if (file.endsWith('.css')) {
    values = [...text.matchAll(/url\(\s*(?:(["'])(.*?)\1|([^)'"]+))\s*\)/gi)].map(m => (m[2] ?? m[3]).trim());
    values.push(...[...text.matchAll(/@import\s+(["'])(.*?)\1/gi)].map(m => m[2]));
  } else if (file.endsWith('.js')) {
    // Static root-relative paths embedded in JS. Runtime data-* paths are covered above.
    values = [...text.matchAll(/(["'`])(\/assets\/[^"'\x60\s]+)\1/g)].map(m => m[2]);
  }
  return values.map(value => resourcePath(value, file)).filter(Boolean);
}

const resources = new Set();
async function include(file, from) {
  if (resources.has(file)) return;
  const absolute = path.resolve(source, file);
  if (!absolute.startsWith(source + path.sep)) throw new Error('Resource outside public: ' + file);
  const info = await stat(absolute).catch(() => null);
  if (!info?.isFile()) throw new Error('Missing static resource: ' + file + ' (referenced by ' + from + ')');
  resources.add(file);
  if (/\.(css|js)$/i.test(file))
    for (const ref of references(await readFile(absolute, 'utf8'), file)) await include(ref, file);
}
for (const [file, html] of htmlFiles)
  for (const ref of references(html, file)) await include(ref, file);
if (resources.has('assets/PretendardVariable.woff2')) await include('assets/Pretendard-LICENSE.txt', 'Pretendard font');

// CSS/JS cache-busting uses the content of each selected source asset.
const versions = new Map();
for (const file of resources) {
  if (/\.(css|js)$/i.test(file)) versions.set(file, createHash('sha256').update(await readFile(path.join(source, file))).digest('hex').slice(0, 12));
}
for (const [file, html] of htmlFiles) {
  htmlFiles.set(file, html.replace(/(\b(?:href|src)\s*=\s*")([^"]+)(")/gi, (match, before, value, after) => {
    const ref = resourcePath(value, file);
    if (!versions.has(ref)) return match;
    const url = new URL(value, site.origin + '/' + file);
    url.searchParams.set('v', versions.get(ref));
    return before + (url.pathname + url.search + url.hash).replaceAll('&', '&amp;') + after;
  }));
}

// Each invocation only replaces its own output directory.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of resources) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(path.join(source, file), destination);
}
for (const [file, html] of htmlFiles) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, html);
}

// Regenerate CSP hashes after rewriting JSON-LD; do not relax script or form policies.
const hashes = new Set();
for (const html of htmlFiles.values()) {
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/.test(match[1])) continue;
    if (!/\btype="application\/ld\+json"/.test(match[1])) throw new Error('Unexpected inline script: review CSP before allowing it');
    hashes.add("'sha256-" + createHash('sha256').update(match[2]).digest('base64') + "'");
  }
}
let headers = await readFile(path.join(source, '_headers'), 'utf8');
if (!/script-src[^;\n]*/.test(headers)) throw new Error('Missing script-src directive in public/_headers');
headers = headers.replace(/script-src[^;\n]*/, directive => directive.replace(/\s+'sha256-[^']*'/g, '') + (hashes.size ? ' ' + [...hashes].join(' ') : ''));
await writeFile(path.join(output, '_headers'), headers);

const destinations = Object.values(site.pages).map(file => file === 'index.html' ? '/' : '/' + file.replace(/index\.html$/, ''));
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  destinations.map(route => '  <url><loc>' + site.origin + route + '</loc></url>').join('\n') + '\n</urlset>\n';
await writeFile(path.join(output, 'sitemap.xml'), sitemap);
await writeFile(path.join(output, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + site.origin + '/sitemap.xml\n');

// Redirects become active ONLY when the existing corporate project is switched
// to dist/walleet, after both service custom domains have been verified.
if (brand === 'walleet') {
  const redirects = [...routes].filter(([, target]) => target.owner !== 'walleet')
    .map(([alias, target]) => alias + ' ' + brands[target.owner].origin + target.destination + ' 301');
  await writeFile(path.join(output, '_redirects'), '# Activate only after both brand domains are live.\n' + redirects.join('\n') + '\n');
}
const files = (await readdir(output, { recursive: true })).length;
console.log('Built ' + site.label + ': dist/' + brand + '/ (' + htmlFiles.size + ' HTML pages, ' + resources.size + ' resources, ' + files + ' directory entries)');
