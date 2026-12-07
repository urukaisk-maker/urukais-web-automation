// Módulo 10: Verificador de enlaces, activos y seguridad estática (v2)
// Uso: node scripts/link-check.js <carpeta> [--out informe] [--json] [--strict] [--external] [--base=/subcarpeta] [--dry-run]
// - Internos: que existan en disco (relativos a la página, directorios -> index.html) y que las anclas (#id) tengan destino.
// - Rutas absolutas (/ruta): avisa si dependen de la base (GitHub Pages en subcarpeta); --base=/prefijo las resuelve sin aviso.
// - Seguridad: target="_blank" sin rel="noopener", esquemas javascript:/data:, externos por HTTP y sin SRI (integrity).
// - Higiene: archivos sensibles en la carpeta publicada (.env, claves, backups, logs, node_modules/.git).
// - --external: comprueba URLs externas (timeout 5s, 1 reintento); 404/410 = roto; 403/429/5xx/timeout = aviso cauteloso.
// - Salida: código 1 si hay rotos (o avisos con --strict); --out genera .json/.md/.html según la extensión; --json imprime el JSON.
// Alcance: reglas estáticas pre-publicación. NO es un escáner de penetración ni sustituye al auditor CWV (módulo 2).
const fs = require('fs');
const path = require('path');

const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) || '.';
const outIdx = args.indexOf('--out');
const outBase = outIdx > -1 ? args[outIdx + 1] : null;
const dryRun = args.includes('--dry-run');
const asJson = args.includes('--json');
const strict = args.includes('--strict');
const checkExternal = args.includes('--external');
const baseArg = args.find((a) => a.startsWith('--base='));
const basePrefix = baseArg ? baseArg.split('=')[1].replace(/\/$/, '') : '';

if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
  console.error(`❌ No se encontró la carpeta "${dir}".`);
  console.error('   Pasa la ruta real de tu proyecto web, p. ej.: node scripts/link-check.js ./mi-web');
  process.exit(1);
}
const root = path.resolve(dir);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
    refs.push({ tag, ref, target: get('target'), rel: get('rel'), integrity: get('integrity') });
  }
  return refs;
}

function scanSensitive() {
  const found = [];
  const visit = (d, rel) => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') {
          found.push({ path: r + '/', message: `Carpeta de desarrollo presente (${e.name}/): exclúyela del despliegue público.` });
          continue;
        }
        visit(path.join(d, e.name), r);
      } else if (e.name !== '.env.example') {
        if (/^\.env($|\.)/.test(e.name)) found.push({ path: r, message: 'Archivo de entorno: puede contener secretos; no lo publiques.' });
        else if (/\.(key|pem|p12|pfx)$/i.test(e.name) || /^id_(rsa|ed25519)$/.test(e.name)) found.push({ path: r, message: 'Posible clave o certificado privado: no debe exponerse.' });
        else if (/\.(bak|orig|log)$/i.test(e.name) || /~$/.test(e.name)) found.push({ path: r, message: 'Archivo temporal o de registro: exclúyelo de la publicación.' });
      }
    }
  };
  visit(root, '');
  return found;
}

function checkPage(file, html) {
  const issues = [];
  const externals = [];
  const refs = extractRefs(html);
  for (const r of refs) {
    // Esquemas peligrosos
    if (/^javascript:/i.test(r.ref)) {
      issues.push({ type: 'aviso', ref: r.ref, message: 'Esquema javascript: peligroso en href/src/action (riesgo de inyección/XSS).' });
      continue;
    }
    if (/^data:/i.test(r.ref)) {
      if (!((r.tag === 'img' || (r.tag === 'link' && /icon/i.test(r.rel))) && /^data:image\//i.test(r.ref))) {
        issues.push({ type: 'aviso', ref: r.ref, message: 'Esquema data: revisa este destino (puede ocultar contenido/ejecución).' });
      }
      continue;
    }
    if (/^(mailto:|tel:)/i.test(r.ref)) continue;
    // Pestaña nueva sin noopener (tabnabbing)
    if (r.tag === 'a' && /_blank/i.test(r.target) && !/\bnoopener\b/i.test(r.rel)) {
      issues.push({ type: 'aviso', ref: r.ref, message: 'target="_blank" sin rel="noopener": la página abierta podría acceder a window.opener.' });
    }
    // Externos
    if (/^(https?:)?\/\//i.test(r.ref)) {
      externals.push(r.ref);
      if (/^http:\/\//i.test(r.ref)) issues.push({ type: 'aviso', ref: r.ref, message: 'Recurso externo cargado por HTTP (sin HTTPS): posible mixed content/bloqueo.' });
      if ((r.tag === 'script' || (r.tag === 'link' && /stylesheet/i.test(r.rel))) && !r.integrity) {
        issues.push({ type: 'aviso', ref: r.ref, message: 'Recurso externo sin SRI: añade integrity="sha384-..." y crossorigin="anonymous" para protegerte si el CDN se compromete.' });
      }
      continue;
    }
    // Internos y anclas
    const [beforeHash, anchor] = r.ref.split('#');
    let pathPart = (beforeHash.split('?')[0] || '').trim();
    if (!pathPart) {
      if (anchor && !idsOf(file).has(anchor)) issues.push({ type: 'ancla', ref: r.ref, message: `Ancla #${anchor} sin destino: no hay ningún id="${anchor}" en esta página.` });
      continue;
    }
    let effective = pathPart;
    try { effective = decodeURIComponent(effective); } catch { /* se deja tal cual */ }
    if (effective.startsWith('/')) {
      if (basePrefix && (effective === basePrefix || effective.startsWith(basePrefix + '/'))) {
        effective = effective.slice(basePrefix.length) || '/';
      } else if (!basePrefix) {
        issues.push({ type: 'aviso', ref: r.ref, message: 'Ruta absoluta ("/…"): en hosting en subcarpeta (p. ej. GitHub Pages) puede apuntar fuera de tu proyecto; usa rutas relativas o --base=/subcarpeta.' });
      }
    }
    let target = effective.startsWith('/') ? path.join(root, effective) : path.resolve(path.dirname(file), effective);
    let exists = fs.existsSync(target);
    if (exists && fs.statSync(target).isDirectory()) {
      target = path.join(target, 'index.html');
      exists = fs.existsSync(target);
    }
    if (!exists && !/\.[a-z0-9]+$/i.test(effective)) {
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
  return { refs: refs.length, issues, externals };
}

function timeoutSignal(ms) {
  if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return AbortSignal.timeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

async function fetchExternal(url) {
  const full = url.startsWith('//') ? 'https:' + url : url;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let res = await fetch(full, { method: 'HEAD', signal: timeoutSignal(5000), redirect: 'follow' });
      if (res.status === 405) res = await fetch(full, { method: 'GET', signal: timeoutSignal(5000), redirect: 'follow' });
      return { status: res.status };
    } catch (e) {
      if (attempt === 1) return { error: (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) ? 'timeout' : 'red' };
    }
  }
  return { error: 'red' };
}

function writeMd(r, file) {
  const lines = [`# 🔗 Informe de enlaces — ${path.basename(root)}`, '',
    `- Páginas: ${r.pages} · Referencias: ${r.refs} · Rotos: ${r.broken} · Avisos: ${r.warnings} · Externos comprobados: ${r.externalChecked}`, ''];
  for (const p of r.results) {
    if (!p.issues.length) continue;
    lines.push(`## ${p.file}`);
    for (const i of p.issues) lines.push(`- ${i.type === 'aviso' ? '⚠️' : '✘'} \`${i.ref}\` — ${i.message}`);
    lines.push('');
  }
  if (r.sensitive.length) {
    lines.push('## Archivos sensibles en la carpeta publicada');
    for (const sf of r.sensitive) lines.push(`- \`${sf.path}\` — ${sf.message}`);
    lines.push('');
  }
  fs.writeFileSync(file, lines.join('\n'));
}

function writeHtml(r, file) {
  const sec = (title, items) => items.length ? `<h2>${title}</h2><ul>${items}</ul>` : '';
  const pageItems = r.results.flatMap((p) => p.issues.map((i) => `<li>${i.type === 'aviso' ? '⚠️' : '✘'} <code>${esc(p.file)} → ${esc(i.ref)}</code>: ${esc(i.message)}</li>`));
  const html = `<!DOCTYPE html>\n<html lang="es"><head><meta charset="UTF-8"><title>Informe de enlaces — Urukais KLick</title><style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#221b4d}h1{color:#6d28d9}code{background:#f3f4f6;padding:.1rem .3rem;border-radius:4px}</style></head><body><h1>🔗 Informe de enlaces</h1><p>Páginas: <b>${r.pages}</b> · Referencias: <b>${r.refs}</b> · Rotos: <b>${r.broken}</b> · Avisos: <b>${r.warnings}</b> · Externos comprobados: <b>${r.externalChecked}</b></p>${sec('Hallazgos', pageItems)}${sec('Archivos sensibles', r.sensitive.map((sf) => `<li><code>${esc(sf.path)}</code>: ${esc(sf.message)}</li>`))}<p><small>Generado con Urukais KLick · Manuel Casimiro Carrasco</small></p></body></html>`;
  fs.writeFileSync(file, html);
}

(async () => {
  const files = walk(dir);
  if (dryRun) {
    let totalRefs = 0;
    for (const f of files) {
      const n = extractRefs(readIf(f) || '').length;
      totalRefs += n;
      console.log(`  + ${path.relative(root, f)} (${n} referencias)`);
    }
    console.log(`🔍 Dry-run: se revisarían ${files.length} página(s) y ${totalRefs} referencia(s) en ${root} (sin comprobar destinos, externos ni sensibles, y sin escribir nada).`);
    process.exit(0);
  }

  const sensitive = scanSensitive();
  const pages = files.map((file) => ({ file: path.relative(root, file), ...checkPage(file, readIf(file) || '') }));

  let externalChecked = 0;
  if (checkExternal) {
    const urls = [...new Set(pages.flatMap((p) => p.externals))].filter((u) => /^https?:\/\//i.test(u) || u.startsWith('//'));
    const outcomes = new Map();
    for (const u of urls) { outcomes.set(u, await fetchExternal(u)); externalChecked++; }
    for (const p of pages) {
      for (const u of p.externals) {
        const o = outcomes.get(u);
        if (!o) continue;
        if (o.status === 404 || o.status === 410) p.issues.push({ type: 'roto', ref: u, message: `Enlace externo roto (HTTP ${o.status}).` });
        else if (o.status === 403 || o.status === 429) p.issues.push({ type: 'aviso', ref: u, message: `El servidor externo bloquea la comprobación (HTTP ${o.status}): posible protección antibots; verifícalo manualmente.` });
        else if (o.status >= 500) p.issues.push({ type: 'aviso', ref: u, message: `Error temporal del servidor externo (HTTP ${o.status}).` });
        else if (o.error) p.issues.push({ type: 'aviso', ref: u, message: o.error === 'timeout' ? 'Sin respuesta del servidor externo (timeout de 5s).' : 'No se pudo contactar el servidor externo (red).' });
      }
    }
  }

  const results = pages.map((p) => ({ file: p.file, refs: p.refs, issues: p.issues }));
  const broken = results.reduce((a, r) => a + r.issues.filter((i) => i.type !== 'aviso').length, 0);
  const warnings = results.reduce((a, r) => a + r.issues.filter((i) => i.type === 'aviso').length, 0) + sensitive.length;
  const totalRefs = results.reduce((a, r) => a + r.refs, 0);
  const report = { generatedAt: new Date().toISOString(), pages: results.length, refs: totalRefs, broken, warnings, externalChecked, sensitive, results };

  if (outBase) {
    if (outBase.endsWith('.md')) writeMd(report, outBase);
    else if (outBase.endsWith('.html') || outBase.endsWith('.htm')) writeHtml(report, outBase);
    else fs.writeFileSync(`${outBase}.json`, JSON.stringify(report, null, 2));
  }

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`🔗 Enlaces revisados: ${totalRefs} referencia(s) en ${results.length} página(s)${checkExternal ? ` · externos comprobados: ${externalChecked}` : ''}${sensitive.length ? ` · sensibles: ${sensitive.length}` : ''}`);
    const ordered = [...results].sort((a, b) => 0);
    for (const r of ordered) for (const i of r.issues) console.log(`  ${i.type === 'aviso' ? '⚠️' : '✘'} ${r.file} → ${i.ref}: ${i.message}`);
    for (const sf of sensitive) console.log(`  ⚠️ sensible: ${sf.path} — ${sf.message}`);
    if (broken) console.log(`✘ ${broken} enlace(s) roto(s)${warnings ? ` y ${warnings} aviso(s)` : ''}. Corrige los destinos antes de publicar.`);
    else console.log(`✔ Sin enlaces rotos${warnings ? ` (${warnings} aviso(s))` : ''}.`);
    if (outBase) console.log(`📄 Informe escrito: ${outBase.endsWith('.md') || outBase.endsWith('.html') || outBase.endsWith('.htm') ? outBase : outBase + '.json'}`);
  }

  process.exit(broken || (strict && warnings) ? 1 : 0);
})().catch((e) => { console.error('❌ Error inesperado en link-check:', e && e.message ? e.message : e); process.exit(2); });
