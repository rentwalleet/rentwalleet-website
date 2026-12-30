import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
// Never publish stale brand output directories from a preceding split build.
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
const versionedAssets = [
  '/assets/company/header.css', '/assets/company/header.js',
  '/assets/company/home.css', '/assets/company/home.js',
  '/assets/sikbujang/site.css', '/assets/sikbujang/site.js',
];
const assetVersions = await Promise.all(versionedAssets.map(async asset => {
  const bytes = await readFile(`dist${asset}`);
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  return [`"${asset}"`, `"${asset}?v=${version}"`];
}));
const pages = (await readdir('dist', { recursive: true })).filter(file => file.endsWith('.html'));
await Promise.all(pages.map(async page => {
  const file = `dist/${page}`;
  const html = await readFile(file, 'utf8');
  const versioned = assetVersions.reduce((text, [reference, replacement]) => text.replaceAll(reference, replacement), html);
  if (versioned !== html) await writeFile(file, versioned);
}));

const hashes = await Promise.all(['index.html', 'imdaeli.html'].map(async page => {
  const html = await readFile(`dist/${page}`, 'utf8');
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  if (!json) throw new Error(`Missing structured data in ${page}`);
  return `'sha256-${createHash('sha256').update(json).digest('base64')}'`;
}));
const headers = await readFile('dist/_headers', 'utf8');
await writeFile('dist/_headers', headers.replace(/'sha256-[^']*'/, hashes.join(' ')));
console.log('Built static site: dist/');
