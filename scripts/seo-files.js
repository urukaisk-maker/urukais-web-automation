// Módulo 11: Generador de sitemap.xml y robots.txt
// Uso: node scripts/seo-files.js <carpeta> [--url=https://tu-web.com] [--out <dir>] [--exclude=admin,privado] [--dry-run]
// - sitemap.xml: URLs reales del proyecto normalizadas (index.html -> /, dir/index.html -> /dir/, resto -> /ruta.html),
//   con <lastmod> de la fecha real de modificación de cada archivo.
// - robots.txt: User-agent: * + Allow: / + Disallow en rutas sensibles + línea Sitemap: al final.
// - Excluye 404.html, informes (informe-cliente.html) y rutas utilitarias/sensibles (las mismas familias que el módulo 9).
// - La URL canónica se infiere de structured-data.json o llms.txt si no se pasa --url.
// - Si ya existe robots.txt, sus Disallow se conservan (unión) al regenerar.
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) || '.';
const urlArg = args.find((a) => a.startsWith('--url='));
const outIdx = args.indexOf('--out');
const outDir = outIdx > -1 ? args[outIdx + 1] : null;
const dryRun = args.includes('--dry-run');
const excludeArg = args.find((a) => a.startsWith('--exclude='));
const extraExcludes = excludeArg ? excludeArg.slice('--exclude='.length).split(',').map((s) => s.trim()).filter(Boolean) : [];

if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
  console.error(`❌ No se encontró la carpeta "${dir}".`);
  console.error('   Pasa la ruta real de tu proyecto web, p. ej.: node scripts/seo-files.js ./mi-web --url=https://tu-web.com');
  process.exit(1);
}
const root = path.resolve(dir);
const outRoot = outDir ? path.resolve(outDir) : root;

function readIf(p) { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } }

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.name === 'node_modules' || e.name.startsWith('.')) return [];
    return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}

// URL canónica: --url o inferida de structured-data.json / llms.txt (módulo 9)
function inferBaseUrl() {
  const sd = readIf(path.join(root, 'structured-data.json'));
  if (sd) {
    try {
      const j = JSON.parse(sd);
      const nodes = Array.isArray(j['@graph']) ? j['@graph'] : [j];
      const site = nodes.find((n) => n && n['@type'] === 'WebSite') || nodes[0];
      if (site && site.url) return site.url;
    } catch { /* se prueba con llms.txt */ }
  }
  const llms = readIf(path.join(root, 'llms.txt'));
  if (llms) {
    const m = llms.match(/^URL:\s*(\S+)/m);
    if (m) return m[1];
  }
  return '';
}

let baseUrl = (urlArg ? urlArg.slice('--url='.length) : inferBaseUrl()).replace(/\/+$/, '');
if (!/^https?:\/\//i.test(baseUrl)) {
  console.error('❌ Falta la URL canónica del sitio. Pásala con --url=https://tu-web.com');
  console.error('   (o genera antes structured-data.json / llms.txt con scripts/ai-ready.js y se inferirá).');
  process.exit(1);
}

// Mismas familias sensibles que el módulo 9 (+ dashboard/privado) + extras del usuario
const SENSITIVE = /(404|login|logout|sign-?in|sign-?up|register|registro|cart|carrito|checkout|admin|dashboard|privado|private|draft|borrador|api)/i;
function isExcluded(rel) {
  const base = path.basename(rel);
  if (base === '404.html' || base === 'informe-cliente.html') return true;
  if (SENSITIVE.test(rel)) return true;
  return extraExcludes.some((x) => rel.includes(x));
}

function locFor(rel) {
  const posix = rel.split(path.sep).join('/');
  if (posix === 'index.html') return baseUrl + '/';
  if (posix.endsWith('/index.html')) return baseUrl + '/' + posix.slice(0, -'index.html'.length);
  return baseUrl + '/' + posix;
}
const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const files = walk(dir);
const included = [];
const excluded = [];
for (const f of files) {
  const rel = path.relative(root, f);
  (isExcluded(rel) ? excluded : included).push({ rel, file: f });
}
if (!included.length) {
  console.error(`❌ No se encontraron páginas públicas en "${dir}" (solo utilitarias o ninguna HTML).`);
  process.exit(1);
}

const urls = included
  .map(({ rel, file }) => ({ loc: locFor(rel), lastmod: fs.statSync(file).mtime.toISOString().slice(0, 10) }))
  .sort((a, b) => a.loc.localeCompare(b.loc));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${escXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`).join('\n')}\n</urlset>\n`;

// robots.txt: base + sensibles estándar + excluidas concretas + Disallow ya existentes
const standardDisallows = ['/admin/', '/api/', '/carrito/', '/checkout/', '/dashboard/', '/login', '/logout', '/privado/', '/private/', '/registro'];
const foundDisallows = excluded.map(({ rel }) => '/' + rel.split(path.sep).join('/'));
const existingRobots = readIf(path.join(root, 'robots.txt')) || '';
const existingDisallows = [...existingRobots.matchAll(/^\s*Disallow:\s*(\S+)/gim)].map((m) => m[1]);
const disallows = [...new Set([...standardDisallows, ...foundDisallows, ...existingDisallows])].sort();
const robots = `# Generado con Urukais KLick (scripts/seo-files.js)\nUser-agent: *\nAllow: /\n${disallows.map((d) => `Disallow: ${d}`).join('\n')}\n\nSitemap: ${baseUrl}/sitemap.xml\n`;

if (dryRun) {
  console.log('🔍 Dry-run: esto es lo que se generaría (sin escribir nada):\n');
  console.log('--- sitemap.xml ---');
  console.log(sitemap);
  console.log('--- robots.txt ---');
  console.log(robots);
  console.log(`Resumen: ${urls.length} URL(s) incluida(s), ${excluded.length} excluida(s) (${excluded.map((e) => e.rel).join(', ') || 'ninguna'}).`);
  process.exit(0);
}

fs.mkdirSync(outRoot, { recursive: true });
fs.writeFileSync(path.join(outRoot, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outRoot, 'robots.txt'), robots);

console.log(`🗺️ sitemap.xml generado (${urls.length} URL(s)) en ${path.join(outRoot, 'sitemap.xml')}`);
console.log(`🤖 robots.txt generado (${disallows.length} Disallow) en ${path.join(outRoot, 'robots.txt')}`);
console.log(`URL canónica: ${baseUrl}`);
if (excluded.length) console.log(`Excluidas (${excluded.length}): ${excluded.map((e) => e.rel).join(', ')}`);
console.log('✔ Descubrimiento listo: sitemap para buscadores, robots en sintonía con el llms.txt del módulo 9.');
