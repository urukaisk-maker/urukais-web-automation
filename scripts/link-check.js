// Módulo 10: Verificador de enlaces, activos y seguridad estática
// Uso: node scripts/link-check.js <carpeta> [--out informe] [--dry-run]
// Revisa que los enlaces internos y los activos (img/CSS/JS) existan en disco,
// que las anclas (#id) apunten a un destino real, y avisa de target="_blank" sin
// rel="noopener" y de recursos externos cargados por HTTP (sin HTTPS).
// Código de salida: 1 si hay enlaces rotos (apto para pipelines), 0 si todo bien.
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) || '.';
const outIdx = args.indexOf('--out');
const outBase = outIdx > -1 ? args[outIdx + 1] : null;
const dryRun = args.includes('--dry-run');

if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
  console.error(`❌ No se encontró la carpeta "${dir}".`);
  console.error('   Pasa la ruta real de tu proyecto web, p. ej.: node scripts/link-check.js ./mi-web');
  process.exit(1);
}
const root = path.resolve(dir);

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.name === 'node_modules' || e.name.startsWith('.')) return [];
    return e.isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}
function readIf(p) { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } }

// Quita comentarios y el contenido de <script>/<style>/<textarea> (código de ejemplo
// o texto literal) para no contar etiquetas que no son enlaces reales.
function stripNonMarkup(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(?:script|style|textarea)\b[^>]*>)[\s\S]*?(<\/(?:script|style|textarea)>)/gi, '$1$2');
}

const idCache = new Map();
function idsOf(file) {
  if (!idCache.has(file)) {
    const html = stripNonMarkup(readIf(file) || '');
    const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
    idCache.set(file, ids);
  }
  return idCache.get(file);
}

function extractRefs(html) {
  const refs = [];
  const tagRe = /<(a|link|img|script|iframe|source|form)\b[^>]*>/gi;
  let m;
  while ((m = tagRe.exec(stripNonMarkup(html)))) {
    const tag = m[1].toLowerCase();
    const attrs = m[0];
    const get = (name) => (attrs.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i')) || [])[1] || '';
    const ref = (tag === 'form' ? get('action') : get('href') || get('src')).trim();
    if (!ref) continue;
    refs.push({ tag, ref, target: get('target'), rel: get('rel') });
  }
  return refs;
}

function classify(ref) {
  if (/^(mailto:|tel:|javascript:|data:)/i.test(ref)) return 'skip';
  if (ref.startsWith('#')) return 'anchor';
  if (/^(https?:)?\/\//i.test(ref)) return 'external';
  return 'internal';
}

function resolveInternal(pageFile, refPath) {
  let p = refPath;
  try { p = decodeURIComponent(p); } catch { /* se deja tal cual */ }
  return p.startsWith('/') ? path.join(root, p) : path.resolve(path.dirname(pageFile), p);
}

function checkPage(file, html) {
  const issues = [];
  const refs = extractRefs(html);
  for (const r of refs) {
    const kind = classify(r.ref);
    if (r.tag === 'a' && /_blank/i.test(r.target) && !/\bnoopener\b/i.test(r.rel)) {
      issues.push({ type: 'aviso', ref: r.ref, message: 'target="_blank" sin rel="noopener": la página abierta podría acceder a window.opener.' });
    }
    if (kind === 'skip') continue;
    if (kind === 'external') {
      if (/^http:\/\//i.test(r.ref)) issues.push({ type: 'aviso', ref: r.ref, message: 'Recurso externo cargado por HTTP (sin HTTPS): puede ser bloqueado o manipulado (mixed content).' });
      continue;
    }
    const [beforeHash, anchor] = r.ref.split('#');
    const pathPart = (beforeHash.split('?')[0] || '').trim();
    if (kind === 'anchor' || !pathPart) {
      if (anchor && !idsOf(file).has(anchor)) issues.push({ type: 'ancla', ref: r.ref, message: `Ancla #${anchor} sin destino: no hay ningún id="${anchor}" en esta página.` });
      continue;
    }
    let target = resolveInternal(file, pathPart);
    let exists = fs.existsSync(target);
    if (exists && fs.statSync(target).isDirectory()) {
      target = path.join(target, 'index.html');
      exists = fs.existsSync(target);
    }
    if (!exists && !/\.[a-z0-9]+$/i.test(pathPart)) {
      const withIndex = path.join(target, 'index.html');
      if (fs.existsSync(withIndex)) { target = withIndex; exists = true; }
    }
    if (!exists) {
      issues.push({ type: 'roto', ref: r.ref, message: `Destino inexistente: ${r.ref} (se esperaba ${path.relative(root, target) || target}).` });
      continue;
    }
    if (anchor && target.toLowerCase().endsWith('.html') && !idsOf(target).has(anchor)) {
      issues.push({ type: 'ancla', ref: r.ref, message: `Ancla #${anchor} sin destino en ${path.relative(root, target)}.` });
    }
  }
  return { refs: refs.length, issues };
}

const files = walk(dir);
if (dryRun) {
  let totalRefs = 0;
  for (const f of files) {
    const n = extractRefs(readIf(f) || '').length;
    totalRefs += n;
    console.log(`  + ${path.relative(root, f)} (${n} referencias)`);
  }
  console.log(`🔍 Dry-run: se revisarían ${files.length} página(s) y ${totalRefs} referencia(s) en ${root} (sin comprobar destinos ni escribir nada).`);
  process.exit(0);
}

const results = files.map((file) => ({ file: path.relative(root, file), ...checkPage(file, readIf(file) || '') }));
const broken = results.reduce((a, r) => a + r.issues.filter((i) => i.type !== 'aviso').length, 0);
const warnings = results.reduce((a, r) => a + r.issues.filter((i) => i.type === 'aviso').length, 0);
const totalRefs = results.reduce((a, r) => a + r.refs, 0);

const report = { generatedAt: new Date().toISOString(), pages: results.length, refs: totalRefs, broken, warnings, results };
if (outBase) fs.writeFileSync(`${outBase}.json`, JSON.stringify(report, null, 2));

console.log(`🔗 Enlaces revisados: ${totalRefs} referencia(s) en ${results.length} página(s)`);
for (const r of results) for (const i of r.issues) console.log(`  ${i.type === 'aviso' ? '⚠️' : '✘'} ${r.file} → ${i.ref}: ${i.message}`);
if (broken) console.log(`✘ ${broken} enlace(s) roto(s)${warnings ? ` y ${warnings} aviso(s)` : ''}. Corrige los destinos antes de publicar.`);
else console.log(`✔ Sin enlaces rotos${warnings ? ` (${warnings} aviso(s) de seguridad)` : ''}.`);
if (outBase) console.log(`📄 Informe JSON: ${outBase}.json`);
process.exit(broken ? 1 : 0);
