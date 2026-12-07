// Módulo 12: Paquete de entrega (cadena pre-publicación)
// Uso: node scripts/bundle.js <carpeta> [--out ruta.zip] [--url=https://tu-web.com] [--fail-under=50] [--force] [--skip=audit,links,ai,seo,report] [--dry-run]
// Encadena las puertas de publicación de la suite y empaqueta el resultado:
//   1. Auditoría (módulo 2)      -> puerta: puntuación >= --fail-under (50 por defecto)
//   2. Enlaces --strict (mód. 10) -> puerta: 0 rotos y 0 avisos (los sensibles no bloquean: se excluyen del ZIP)
//   3. IA Ready (módulo 9)       -> genera llms.txt + structured-data.json
//   4. Sitemap/robots (mód. 11)  -> genera sitemap.xml + robots.txt (URL inferida si no se pasa --url)
//   5. Informe cliente (mód. 8)  -> informe-cliente.html cruzado con el monitor si hay historial
//   6. ZIP (STORE, sin dependencias) con todo lo anterior + bundle-report.json
// - Nunca incluye node_modules/, .git/ ni archivos sensibles (.env, *.key, *.pem, logs, backups...): los lista como excluidos.
// - --force: las puertas avisan pero el paquete se genera igual. --dry-run: solo puertas y plan, no escribe nada.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const { checkNode } = require('./lib/check-env');
checkNode();

const args = process.argv.slice(2);
const dirArg = args.find((a) => !a.startsWith('--')) || '.';
const outIdx = args.indexOf('--out');
const outEq = args.find((a) => a.startsWith('--out='));
const outArg = outEq ? outEq.slice('--out='.length) : (outIdx > -1 ? args[outIdx + 1] : null);
const urlArg = args.find((a) => a.startsWith('--url='));
const failArg = args.find((a) => a.startsWith('--fail-under='));
const failUnder = failArg ? Math.max(0, parseInt(failArg.slice('--fail-under='.length), 10) || 0) : 50;
const force = args.includes('--force');
const dryRun = args.includes('--dry-run');
const skipArg = args.find((a) => a.startsWith('--skip='));
const skip = new Set(skipArg ? skipArg.slice('--skip='.length).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) : []);

if (!fs.existsSync(dirArg) || !fs.statSync(dirArg).isDirectory()) {
  console.error(`❌ No se encontró la carpeta "${dirArg}".`);
  console.error('   Pasa la ruta real de tu proyecto web, p. ej.: node scripts/bundle.js ./mi-web --url=https://tu-web.com');
  process.exit(1);
}
const root = path.resolve(dirArg);
const baseName = path.basename(root);
const today = new Date().toISOString().slice(0, 10);
const outPath = outArg ? path.resolve(outArg) : path.join(process.cwd(), `${baseName}-${today}-bundle.zip`);
const SCRIPTS = __dirname;

function runStep(script, stepArgs) {
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, script), ...stepArgs], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (r.error) throw new Error(`No se pudo ejecutar ${script}: ${r.error.message}`);
  return r;
}
const SENSITIVE_FILE = (base) =>
  (/^\.env($|\.)/.test(base) && base !== '.env.example') ||
  /\.(key|pem|p12|pfx|bak|orig|log)$/i.test(base) ||
  /^id_(rsa|ed25519|ecdsa|dsa)/i.test(base);
const SKIP_DIRS = new Set(['node_modules', '.git']);

function walk(dir, relBase, acc) {
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const rel = relBase ? `${relBase}/${name}` : name;
    const st = fs.statSync(full);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(full, rel, acc); continue; }
    acc.push({ rel, full, mtime: st.mtime, size: st.size });
  }
  return acc;
}

/* ---------- ZIP mínimo (método STORE, sin compresión, sin dependencias) ---------- */
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dosTime(d) {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const dt = new Date(d);
  const date = ((clamp(dt.getFullYear(), 1980, 2107) - 1980) << 9) | (clamp(dt.getMonth() + 1, 1, 12) << 5) | clamp(dt.getDate(), 1, 31);
  const time = (clamp(dt.getHours(), 0, 23) << 11) | (clamp(dt.getMinutes(), 0, 59) << 5) | clamp(Math.floor(dt.getSeconds() / 2), 0, 29);
  return { date, time };
}
function buildZip(entries) {
  const chunks = [], central = [];
  let offset = 0;
  for (const e of entries) {
    const nameB = Buffer.from(e.name, 'utf8');
    const crc = crc32(e.data);
    const { date, time } = dosTime(e.mtime || new Date());
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(e.data.length, 18); local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(nameB.length, 26); local.writeUInt16LE(0, 28);
    chunks.push(local, nameB, e.data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x800, 8);
    cen.writeUInt16LE(0, 10); cen.writeUInt16LE(time, 12); cen.writeUInt16LE(date, 14);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(e.data.length, 20); cen.writeUInt32LE(e.data.length, 24);
    cen.writeUInt16LE(nameB.length, 28); cen.writeUInt32LE(offset, 42);
    central.push(cen, nameB);
    offset += 30 + nameB.length + e.data.length;
  }
  const cenSize = central.reduce((a, c) => a + c.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cenSize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, ...central, end]);
}

const steps = {};
let gateFailed = false;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'urukais-bundle-'));
try {
  console.log(`📦 Paquete de entrega — ${baseName}${dryRun ? ' (dry-run: no se escribe nada)' : ''}`);
  console.log(`   Cadena: auditoría → enlaces --strict → IA Ready → sitemap/robots → informe → ZIP`);
  if (skip.size) console.log(`   Saltando: ${[...skip].join(', ')}`);
  if (force) console.log('   ⚠️ --force: las puertas avisan pero no bloquean.');

  /* 1 · Auditoría */
  let auditJson = null;
  if (skip.has('audit')) {
    steps.audit = { ok: null, note: 'saltado con --skip=audit' };
    console.log('\n🔍 1/6 Auditoría — saltada (--skip=audit)');
  } else {
    const r = runStep('audit.js', [root, '--out', path.join(tmp, 'audit')]);
    const jsonPath = path.join(tmp, 'audit.json');
    if (r.status !== 0 || !fs.existsSync(jsonPath)) {
      console.error(`\n❌ La auditoría falló y no se puede evaluar la puerta de publicación:\n${(r.stderr || r.stdout || '').trim()}`);
      process.exit(1);
    }
    auditJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const ok = auditJson.score >= failUnder;
    steps.audit = { score: auditJson.score, threshold: failUnder, pages: auditJson.pages, ok };
    console.log(`\n🔍 1/6 Auditoría — puntuación ${auditJson.score}/100 (umbral ${failUnder}) en ${auditJson.pages} página(s) ${ok ? '✔' : '✘'}`);
    if (!ok) gateFailed = true;
  }

  /* 2 · Enlaces (strict) */
  if (skip.has('links')) {
    steps.links = { ok: null, note: 'saltado con --skip=links' };
    console.log('\n🔗 2/6 Enlaces — saltado (--skip=links)');
  } else {
    const r = runStep('link-check.js', [root, '--strict', '--json']);
    const out = r.stdout || '';
    let report = null;
    try { report = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch { /* abajo */ }
    if (!report) {
      console.error(`\n❌ El verificador de enlaces no devolvió un informe válido:\n${(r.stderr || out || '').trim()}`);
      process.exit(1);
    }
    const sensCount = Array.isArray(report.sensitive) ? report.sensitive.length : 0;
    const warnGate = report.warnings - sensCount;
    const ok = report.broken === 0 && warnGate === 0;
    steps.links = { broken: report.broken, warnings: report.warnings, sensitive: sensCount, refs: report.refs, pages: report.pages, ok };
    console.log(`\n🔗 2/6 Enlaces (--strict) — ${report.refs} referencia(s), ✘ ${report.broken} roto(s), ⚠️ ${report.warnings} aviso(s)${sensCount ? ` (${sensCount} de archivos sensibles, excluidos del ZIP)` : ''} ${ok ? '✔' : '✘'}`);
    if (!ok) gateFailed = true;
  }

  if (gateFailed && !force) {
    console.error('\n❌ Puerta de publicación cerrada: corrige lo anterior y vuelve a intentarlo, o usa --force para empaquetar de todos modos.');
    process.exit(1);
  }
  if (gateFailed && force) console.log('\n⚠️ Puerta cerrada, pero --force: se genera el paquete igualmente.');

  if (dryRun) {
    console.log('\n🧪 Dry-run: puertas evaluadas. En una ejecución real se generarían llms.txt/structured-data.json (mód. 9), sitemap.xml/robots.txt (mód. 11), informe-cliente.html (mód. 8) y el ZIP final.');
    console.log(`   ZIP previsto: ${outPath}`);
    process.exit(gateFailed ? 1 : 0);
  }

  /* 3 · IA Ready */
  if (skip.has('ai')) {
    steps.ai = { ok: null, note: 'saltado con --skip=ai' };
    console.log('\n🤖 3/6 IA Ready — saltado (--skip=ai)');
  } else {
    const aiArgs = [root, ...(urlArg ? [urlArg] : [])];
    const r = runStep('ai-ready.js', aiArgs);
    steps.ai = { ok: r.status === 0 };
    console.log(`\n🤖 3/6 IA Ready — llms.txt + structured-data.json ${r.status === 0 ? 'generados ✔' : 'con avisos ⚠️'}`);
    if (r.status !== 0) console.log(`   ${(r.stderr || r.stdout || '').trim().split('\n').slice(-2).join('\n   ')}`);
  }

  /* 4 · Sitemap / robots */
  if (skip.has('seo')) {
    steps.seo = { ok: null, note: 'saltado con --skip=seo' };
    console.log('\n🗺️  4/6 Sitemap/robots — saltado (--skip=seo)');
  } else {
    const seoArgs = [root, ...(urlArg ? [urlArg] : [])];
    const r = runStep('seo-files.js', seoArgs);
    steps.seo = { ok: r.status === 0, note: r.status === 0 ? 'generados' : 'no generados (sin URL canónica: pasa --url=https://…)' };
    console.log(`\n🗺️  4/6 Sitemap/robots — ${r.status === 0 ? 'sitemap.xml + robots.txt ✔' : 'omitidos ⚠️ (pasa --url=https://tu-web.com para generarlos)'}`);
  }

  /* 5 · Informe para el cliente */
  let informeTmp = null;
  if (skip.has('report') || !auditJson) {
    steps.report = { ok: null, note: skip.has('report') ? 'saltado con --skip=report' : 'sin auditoría previa' };
    console.log('\n📊 5/6 Informe — saltado');
  } else {
    informeTmp = path.join(tmp, 'informe-cliente.html');
    const repArgs = [path.join(tmp, 'audit.json'), informeTmp];
    const monPath = path.join(root, 'monitor-history.json');
    if (fs.existsSync(monPath)) repArgs.push(monPath);
    const r = runStep('report.js', repArgs);
    const ok = r.status === 0 && fs.existsSync(informeTmp);
    steps.report = { ok, note: ok ? 'informe-cliente.html generado' : 'no se pudo generar' };
    console.log(`\n📊 5/6 Informe — informe-cliente.html ${ok ? 'generado ✔' : 'con avisos ⚠️'}`);
    if (!ok) informeTmp = null;
  }

  /* 6 · ZIP */
  console.log('\n🗜️  6/6 Empaquetando…');
  const files = walk(root, '', []);
  const entries = [];
  const excluded = [];
  for (const f of files) {
    const base = path.basename(f.rel);
    if (f.full === outPath) { excluded.push(`${f.rel} (el propio ZIP)`); continue; }
    if (SENSITIVE_FILE(base)) { excluded.push(`${f.rel} (sensible)`); continue; }
    if (f.rel === 'bundle-report.json') { excluded.push(`${f.rel} (se regenera dentro del ZIP)`); continue; }
    if (f.rel === 'informe-cliente.html' && informeTmp) { excluded.push(`${f.rel} (sustituido por el informe recién generado)`); continue; }
    entries.push({ name: f.rel, data: fs.readFileSync(f.full), mtime: f.mtime });
  }
  if (informeTmp) entries.push({ name: 'informe-cliente.html', data: fs.readFileSync(informeTmp), mtime: new Date() });

  const reportData = {
    generatedAt: new Date().toISOString(),
    project: baseName,
    url: urlArg ? urlArg.slice('--url='.length) : null,
    forced: force && gateFailed,
    steps,
    excluded,
    files: entries.map((e) => e.name),
  };
  entries.push({ name: 'bundle-report.json', data: Buffer.from(JSON.stringify(reportData, null, 2) + '\n', 'utf8'), mtime: new Date() });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  const zipBuf = buildZip(entries);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, zipBuf);

  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log(`   ✔ ${entries.length} archivo(s) · ${kb(zipBuf.length)}`);
  if (excluded.length) console.log(`   ⚠️ Excluidos: ${excluded.join(' · ')}`);
  console.log(`\n🎉 Paquete listo: ${outPath}`);
  console.log('   Siguiente paso: descomprime, revisa informe-cliente.html y bundle-report.json, y publica la carpeta.');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
