// 🧪 Urukais KLick — batería de pruebas (sin dependencias extra, solo Node + sharp)
// Uso: npm install && npm test
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawnSync, execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const ROOT = path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'urukais-tests-'));
let passed = 0;
let failed = 0;
const failures = [];

function ok(cond, name) {
  if (cond) { passed++; console.log(`  ✔ ${name}`); }
  else { failed++; failures.push(name); console.log(`  ✘ ${name}`); }
}
function section(title) { console.log(`\n${title}`); }
function run(args, opts = {}) {
  const r = spawnSync(process.execPath, args, { cwd: opts.cwd || ROOT, encoding: 'utf8', env: { ...process.env, ...(opts.env || {}) } });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
async function runAsync(args, opts = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, args, { cwd: opts.cwd || ROOT, env: { ...process.env, ...(opts.env || {}) } });
    return { status: 0, out: stdout + stderr };
  } catch (e) {
    return { status: e.code ?? 1, out: (e.stdout || '') + (e.stderr || '') + (e.message || '') };
  }
}
const exists = (p) => fs.existsSync(p);
const read = (p) => fs.readFileSync(p, 'utf8');

async function main() {
  console.log(`🧪 Urukais KLick — pruebas en ${TMP}\n`);

  // ---------- 1. Scaffold ----------
  section('🏗️ 1 · Generador de proyectos');
  for (const type of ['landing', 'portafolio', 'tienda', 'blog']) {
    const dir = path.join(TMP, `proj-${type}`);
    const r = run([path.join(ROOT, 'scripts/scaffold.js'), type, dir]);
    ok(r.status === 0, `scaffold ${type} sin errores`);
    ok(exists(path.join(dir, '404.html')), `${type}: 404.html`);
    ok(exists(path.join(dir, 'manifest.webmanifest')), `${type}: manifest.webmanifest`);
    ok(exists(path.join(dir, '.github/workflows/deploy.yml')), `${type}: workflow de despliegue`);
    ok(read(path.join(dir, 'README.md')).includes('Core Web Vitals'), `${type}: README con checklist CWV`);
  }
  const dryDir = path.join(TMP, 'proj-dry');
  const dry = run([path.join(ROOT, 'scripts/scaffold.js'), 'landing', dryDir, '--dry-run']);
  ok(dry.status === 0 && !exists(dryDir), '--dry-run no crea nada en disco');
  const dockerDir = path.join(TMP, 'proj-docker');
  run([path.join(ROOT, 'scripts/scaffold.js'), 'landing', dockerDir, '--docker', '--git']);
  ok(exists(path.join(dockerDir, 'Dockerfile')) && exists(path.join(dockerDir, 'nginx.conf')), '--docker genera Dockerfile + nginx.conf');
  ok(exists(path.join(dockerDir, '.git')), '--git inicializa el repositorio');

  // ---------- 2. Componentes ----------
  const scAuditDir = path.join(TMP, 'scaffold-audit');
  run([path.join(ROOT, 'scripts/scaffold.js'), 'tienda', scAuditDir, '--ai-ready']);
  run([path.join(ROOT, 'scripts/audit.js'), scAuditDir, '--out', path.join(TMP, 'inf-scaffold')]);
  const scScore = JSON.parse(read(path.join(TMP, 'inf-scaffold.json'))).score;
  ok(scScore >= 90, `scaffold --ai-ready nace con auditoría ≥90 (es ${scScore})`);
  section('🧩 2 · Generador de componentes');
  run([path.join(ROOT, 'scripts/component.js'), 'TarjetaProducto']);
  ok(exists(path.join(ROOT, 'components/TarjetaProducto/TarjetaProducto.html')), 'TarjetaProducto.html creado');
  ok(exists(path.join(ROOT, 'components/TarjetaProducto/tarjeta-producto.css')), 'tarjeta-producto.css creado');
  const collision = run([path.join(ROOT, 'scripts/component.js'), 'TarjetaProducto']);
  ok(collision.status !== 0, 'colisión de nombre detectada (exit != 0)');
  const modalDry = run([path.join(ROOT, 'scripts/component.js'), 'MiModal', 'modal', '--dry-run']);
  ok(modalDry.status === 0 && !exists(path.join(ROOT, 'components/MiModal')), 'MiModal modal --dry-run no escribe');
  run([path.join(ROOT, 'scripts/component.js'), 'MiModal', 'modal']);
  ok(read(path.join(ROOT, 'components/MiModal/MiModal.html')).includes('role="dialog"'), 'MiModal es un modal accesible');
  fs.rmSync(path.join(ROOT, 'components/TarjetaProducto'), { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'components/MiModal'), { recursive: true, force: true });

  // ---------- 3. Auditor ----------
  section('🔍 3 · Auditor de calidad');
  const badDir = path.join(TMP, 'site-bad'); fs.mkdirSync(badDir, { recursive: true });
  fs.writeFileSync(path.join(badDir, 'index.html'), `<!doctype html><html><head><title>X</title>
<script src="app.js"></script>
<style>body{outline:none}</style></head>
<body><header><h1 style="opacity:0">Hero oculto</h1></header>
<img src="hero.jpg" loading="lazy" fetchpriority="low">
<img src="foto.png">
<div id="dup"></div><span id="dup"></span>
<button onclick="while(true){}">Pesado</button>
<input type="text">
</body></html>`);
  let r = run([path.join(ROOT, 'scripts/audit.js'), badDir, '--out', path.join(TMP, 'inf-bad')]);
  ok(r.status === 0, 'auditoría de muestra mala termina bien');
  const bad = JSON.parse(read(path.join(TMP, 'inf-bad.json')));
  const msgs = bad.results.flatMap((x) => x.issues.map((i) => i.message)).join('\n');
  ok(/hero.*lazy|principal.*lazy/i.test(msgs), 'detecta hero con lazy');
  ok(/width\/height/.test(msgs), 'detecta imágenes sin dimensiones');
  ok(/bloqueante/.test(msgs), 'detecta script bloqueante en head');
  ok(/duplicados/.test(msgs), 'detecta IDs duplicados');
  ok(/canonical/.test(msgs) && /Open Graph/.test(msgs), 'detecta falta de canonical/OG');
  ok(/opacity:0/.test(msgs), 'detecta elemento principal oculto (LCP)');
  ok(/manejador|bucle/.test(msgs), 'detecta manejador pesado (INP)');
  ok(bad.score < 100, `puntuación coherente <100 (es ${bad.score})`);
  ok(exists(path.join(TMP, 'inf-bad.html')), 'genera informe HTML legible');

  const cwvDir = path.join(TMP, 'site-cwv'); fs.mkdirSync(cwvDir, { recursive: true });
  fs.writeFileSync(path.join(cwvDir, 'index.html'), `<!doctype html><html lang="es"><head><title>Web CWV mala</title>
<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">
<style>@font-face{font-family:X;src:url(x.woff2)} body{outline:none}</style></head>
<body><div class="cookie-banner" style="position:fixed;top:0">Aviso</div>
<main><h1>Principal</h1><h3>Salto</h3>
<video src="v.mp4"></video><iframe src="https://example.com"></iframe>
<div onclick="go()">Clic</div><span tabindex="3">Tab</span>
<img src="imagen.jpg" alt="imagen principal">
<input id="huerfano" type="text"><p aria-foo="x" style="color:#ffffff">Claro</p>
</main></body></html>`);
  run([path.join(ROOT, 'scripts/audit.js'), cwvDir, '--out', path.join(TMP, 'inf-cwv')]);
  const cwv = JSON.parse(read(path.join(TMP, 'inf-cwv.json')));
  const cmsgs = cwv.results.flatMap((x) => x.issues.map((i) => i.message)).join('\n');
  ok(/preconnect/.test(cmsgs), 'CWV: fuentes sin preconnect');
  ok(/font-display/.test(cmsgs), 'CWV: @font-face sin font-display');
  ok(/sin width\/height/.test(cmsgs), 'CWV: vídeo/iframe sin dimensiones');
  ok(/banner|aviso|dinámico/.test(cmsgs), 'CWV: banner superior dinámico (CLS)');
  ok(/encabezados/.test(cmsgs), 'A11y: salto de encabezados h1→h3');
  ok(/clicable no accesible/.test(cmsgs), 'A11y: div clicable sin teclado');
  ok(/tabindex positivo/.test(cmsgs), 'A11y: tabindex positivo');
  ok(/sin etiqueta asociada/.test(cmsgs), 'A11y: campo huérfano (id sin label)');
  ok(/ARIA no válido/.test(cmsgs), 'A11y: atributo ARIA inválido');
  ok(/bajo contraste/.test(cmsgs), 'A11y: posible bajo contraste');
  ok(/focus|outline/.test(cmsgs), 'A11y: outline:none sin foco visible');

  const cleanDir = path.join(TMP, 'site-clean'); fs.mkdirSync(cleanDir, { recursive: true });
  fs.writeFileSync(path.join(cleanDir, 'index.html'), `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Web limpia de referencia</title>
<meta name="description" content="Página de referencia bien construida para comprobar que el auditor no da falsos positivos.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="https://example.com/">
<meta property="og:title" content="Web limpia">
<meta name="theme-color" content="#07051a">
<link rel="icon" href="favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">
<style>@font-face{font-family:X;src:url(x.woff2);font-display:swap} :focus-visible{outline:2px solid #22d3ee}</style>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Limpia"}</script>
<script type="speculationrules">{"prefetch":[{"source":"document"}]}</script>
<script src="app.js" defer></script></head>
<body><a href="#main" class="skip">Saltar al contenido</a>
<header><nav><a href="/">Inicio</a></nav></header>
<main id="main"><h1>Titular principal</h1>
<img src="hero.webp" width="1200" height="800" fetchpriority="high" alt="Equipo trabajando en el futuro">
<h2>Sección</h2>
<img src="foto.webp" width="800" height="600" loading="lazy" alt="Detalle del proyecto">
<img src="deco.svg" width="100" height="100" alt="">
<video width="640" height="360" src="v.mp4"></video>
<form><label for="n">Nombre</label><input id="n" type="text"><button type="submit">Enviar</button></form>
</main><footer>Fin</footer></body></html>`);
  fs.writeFileSync(path.join(cleanDir, 'llms.txt'), '# Web limpia\n\n> Referencia de auditoría sin falsos positivos.\n\n## Páginas\n- [Inicio](index.html)\n');
  run([path.join(ROOT, 'scripts/audit.js'), cleanDir, '--out', path.join(TMP, 'inf-clean')]);
  const clean = JSON.parse(read(path.join(TMP, 'inf-clean.json')));
  ok(clean.score >= 90, `página limpia ≥90 (es ${clean.score})`);
  ok(clean.results[0].issues.length === 0, `sin falsos positivos (issues: ${clean.results[0].issues.map((i) => i.message).join(' | ') || 'ninguno'})`);

  const under100 = run([path.join(ROOT, 'scripts/audit.js'), badDir, '--out', path.join(TMP, 'inf-u1'), '--fail-under=100']);
  const under0 = run([path.join(ROOT, 'scripts/audit.js'), badDir, '--out', path.join(TMP, 'inf-u2'), '--fail-under=0']);
  ok(under100.status !== 0, '--fail-under=100 bloquea (exit != 0)');
  ok(under0.status === 0, '--fail-under=0 permite (exit 0)');
  const lh = run([path.join(ROOT, 'scripts/audit.js'), cleanDir, '--out', path.join(TMP, 'inf-lh'), '--lighthouse']);
  ok(/Lighthouse/.test(lh.out), '--lighthouse informa (disponible o cómo instalarlo)');

  const noDir = run([path.join(ROOT, 'scripts/audit.js'), path.join(TMP, 'no-existe-xyz')]);
  ok(noDir.status !== 0 && noDir.out.includes('No se encontró la carpeta') && !noDir.out.includes('at Object.'), 'carpeta inexistente: error claro sin stack trace');
  // ---------- 4. Optimizador ----------
  section('🖼️ 4 · Optimizador de imágenes');
  let sharp;
  try { sharp = require('sharp'); } catch { sharp = null; }
  if (!sharp) {
    ok(false, 'sharp instalado (ejecuta: npm install)');
  } else {
    const imgIn = path.join(TMP, 'img-in'); fs.mkdirSync(imgIn, { recursive: true });
    await sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 120, g: 80, b: 200 }, noise: { type: 'gaussian', mean: 128, sigma: 40 } } }).png().toFile(path.join(imgIn, 'grande.png'));
    await sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 40, g: 180, b: 220 } } }).jpeg().toFile(path.join(imgIn, 'pequena.jpg'));
    const opt = run([path.join(ROOT, 'scripts/optimize-images.js'), imgIn, path.join(TMP, 'img-out'), '--widths=480,800,1200', '--formats=avif,webp']);
    ok(opt.status === 0, 'optimizador sin errores');
    ok(exists(path.join(TMP, 'img-out/optimization-report.json')), 'crea optimization-report.json');
    ok(exists(path.join(TMP, 'img-out/grande-1200.avif')) && exists(path.join(TMP, 'img-out/grande-480.webp')), 'variantes AVIF/WebP 480–1200');
    const rep = JSON.parse(read(path.join(TMP, 'img-out/optimization-report.json')));
    ok(rep.length >= 12 && rep.every((x) => x.bytes > 0), `reporte con ${rep.length} variantes y pesos > 0`);
    run([path.join(ROOT, 'scripts/optimize-images.js'), imgIn, path.join(TMP, 'img-q30'), '--quality=30', '--formats=webp', '--widths=800']);
    run([path.join(ROOT, 'scripts/optimize-images.js'), imgIn, path.join(TMP, 'img-q95'), '--quality=95', '--formats=webp', '--widths=800']);
    const q30 = fs.statSync(path.join(TMP, 'img-q30/grande-800.webp')).size;
    const q95 = fs.statSync(path.join(TMP, 'img-q95/grande-800.webp')).size;
    ok(q30 < q95, `--quality cambia el peso (30=${q30}B < 95=${q95}B)`);
  }

  // ---------- 5. Gestor de contenido ----------
  section('✍️ 5 · Gestor de contenido');
  const mdIn = path.join(TMP, 'md-in'); fs.mkdirSync(mdIn, { recursive: true });
  fs.writeFileSync(path.join(mdIn, 'post.md'), `---\ntitle: Post del futuro\ndate: 2026-12-06\nsummary: Resumen del post\ntags: web, futuro\n---\n\n# Post del futuro\n\nHola **mundo** con [enlace](https://example.com).\n\n| Métrica | Objetivo |\n|---|---|\n| LCP | ≤2,5s |\n\n- [x] Hecho\n- [ ] Pendiente\n`);
  fs.writeFileSync(path.join(mdIn, 'segundo.md'), '# Segundo\n\nTexto.\n');
  run([path.join(ROOT, 'scripts/md-to-html.js'), mdIn, path.join(TMP, 'md-out')]);
  const postHtml = read(path.join(TMP, 'md-out/post.html'));
  ok(postHtml.includes('Resumen del post') && postHtml.includes('2026-12-06'), 'metadatos (resumen/fecha) en el HTML');
  ok(postHtml.includes('<table>') && postHtml.includes('</table>'), 'tabla convertida sin etiquetas rotas');
  ok(postHtml.includes('checked'), 'lista de tareas convertida');
  ok(exists(path.join(TMP, 'md-out/index.html')) && read(path.join(TMP, 'md-out/index.html')).includes('Post del futuro'), 'índice generado con enlace al post');

  // ---------- 6. Monitor ----------
  section('📡 6 · Monitor de sitios');
  const siteServer = http.createServer((req, res) => {
    if (req.url === '/ok') { res.writeHead(200); res.end('ok'); }
    else if (req.url === '/error') { res.writeHead(500); res.end('boom'); }
    else { res.writeHead(404); res.end(); }
  });
  const hookHits = [];
  const hookServer = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { hookHits.push(b); res.writeHead(200); res.end('ok'); });
  });
  await new Promise((r) => siteServer.listen(0, '127.0.0.1', r));
  await new Promise((r) => hookServer.listen(0, '127.0.0.1', r));
  const sitePort = siteServer.address().port;
  const hookPort = hookServer.address().port;
  const monDir = path.join(TMP, 'mon-out'); fs.mkdirSync(monDir, { recursive: true });
  const sitesFile = path.join(monDir, 'sites.json');
  fs.writeFileSync(sitesFile, JSON.stringify([
    { name: 'Local OK', url: `http://127.0.0.1:${sitePort}/ok` },
    { name: 'Local Error', url: `http://127.0.0.1:${sitePort}/error` },
    { name: 'Caído', url: 'http://127.0.0.1:1/' },
  ]));
  const mon = await runAsync([path.join(ROOT, 'scripts/monitor.js'), sitesFile], {
    cwd: monDir,
    env: { WEBHOOK_URL: `http://127.0.0.1:${hookPort}/hook`, MONITOR_EMAIL: 'test@example.com' },
  });
  ok(mon.status === 0, 'monitor termina sin crashear');
  ok(exists(path.join(monDir, 'monitor-history.json')), 'crea monitor-history.json');
  const hist = JSON.parse(read(path.join(monDir, 'monitor-history.json')));
  ok(hist.length === 3 && hist[0].status === 200 && hist[1].status === 500, 'registra códigos HTTP 200/500');
  const mlog = JSON.parse(read(path.join(monDir, 'monitor-log.json')));
  ok(mlog.uptime[`http://127.0.0.1:${sitePort}/ok`] === 100, 'uptime 100% en sitio OK');
  ok(hookHits.length >= 2, `webhook genérico recibió ${hookHits.length} avisos`);
  ok(exists(path.join(monDir, 'alertas-email.log')) && read(path.join(monDir, 'alertas-email.log')).includes('test@example.com'), 'correo simulado queda en alertas-email.log');
  siteServer.close(); hookServer.close();

  // ---------- 7. Informes ----------
  section('📊 7 · Informes para clientes');
  const rep2 = run([path.join(ROOT, 'scripts/report.js'), path.join(TMP, 'inf-bad.json'), path.join(TMP, 'informe-cliente.html'), path.join(monDir, 'monitor-history.json')]);
  ok(rep2.status === 0, 'informe cruzado generado');
  const repHtml = read(path.join(TMP, 'informe-cliente.html'));
  ok(repHtml.includes('Estado según el monitor'), 'incluye sección del monitor');
  ok(repHtml.includes('Recomendaciones automáticas'), 'incluye recomendaciones automáticas');
  ok(/Uptime|%/.test(repHtml), 'muestra uptime/incidencias');
  run([path.join(ROOT, 'scripts/report.js'), path.join(TMP, 'inf-clean.json'), path.join(TMP, 'rep-solo.html')]);
  const repSolo = read(path.join(TMP, 'rep-solo.html'));
  ok(repSolo.includes('Sin datos de monitorización todavía') && !repSolo.includes('NaN') && !repSolo.includes('undefined'), 'informe sin historial: monitor en estado vacío claro');
  ok(repSolo.includes('@media print'), 'informe con estilos de impresión (@media print)');
  ok(!repSolo.includes('<b>Proyecto:</b> /'), 'informe: proyecto sin ruta absoluta');

  // ---------- 8. Pipeline (estático; la validación real es la PR en GitHub) ----------
  section('🚀 8 · Pipeline de despliegue');
  const yml = read(path.join(ROOT, '.github/workflows/deploy.yml'));
  ok(yml.includes('--fail-under=50'), 'bloquea el despliegue si la auditoría < 50');
  ok(yml.includes('cancel-in-progress: false'), 'concurrencia sin cancelar despliegues');
  ok(yml.includes('pages: write') && yml.includes('id-token: write'), 'permisos Pages correctos');
  ok(yml.includes('jobs:') && yml.includes('calidad:') && yml.includes('publicar:'), 'jobs calidad/publicar definidos');
  console.log('  ℹ️  Validación real: PR en GitHub (verificar en la pestaña Actions).');

  // ---------- 9. IA Ready ----------
  section('🤖 9 · IA Ready + Speculation');
  const aiDir = path.join(TMP, 'ai-proj'); fs.mkdirSync(aiDir, { recursive: true });
  fs.writeFileSync(path.join(aiDir, 'index.html'), '<!doctype html><html lang="es"><head><title>Mi tienda del futuro</title><meta name="description" content="Tienda de ejemplo para probar el módulo 9 de Urukais KLick."></head><body><h1>Tienda</h1><a href="productos.html">Productos</a> <a href="https://example.com">Externo</a></body></html>');
  const aiRun = run([path.join(ROOT, 'scripts/ai-ready.js'), aiDir, '--inject', '--speculation', '--url=https://example.com/tienda']);
  ok(aiRun.status === 0, 'ai-ready sin errores');
  ok(exists(path.join(aiDir, 'llms.txt')) && read(path.join(aiDir, 'llms.txt')).includes('Mi tienda del futuro'), 'genera llms.txt con el título');
  ok(exists(path.join(aiDir, 'structured-data.json')), 'genera structured-data.json');
  const aiHtml = read(path.join(aiDir, 'index.html'));
  ok(aiHtml.includes('application/ld+json'), 'inyecta JSON-LD en el head');
  ok(aiHtml.includes('speculationrules'), 'inyecta Speculation Rules');
  run([path.join(ROOT, 'scripts/ai-ready.js'), aiDir, '--inject', '--speculation']);
  const aiHtml2 = read(path.join(aiDir, 'index.html'));
  ok((aiHtml2.match(/application\/ld\+json/g) || []).length === 1 && (aiHtml2.match(/speculationrules/g) || []).length === 1, 'inyección idempotente (sin duplicados)');

  // Módulo 9 refinado: sin metadatos, artículo+producto, exclusiones y scaffold --ai-ready
  const aiMin = path.join(TMP, 'ai-min'); fs.mkdirSync(aiMin, { recursive: true });
  fs.writeFileSync(path.join(aiMin, 'index.html'), '<html><head></head><body><p>Sin título ni enlaces</p></body></html>');
  const aiMinRun = run([path.join(ROOT, 'scripts/ai-ready.js'), aiMin]);
  ok(aiMinRun.status === 0 && read(path.join(aiMin, 'llms.txt')).includes('Sitio web'), 'ai-ready sin metadatos: no crashea y usa título por defecto');
  const aiShop = path.join(TMP, 'ai-shop'); fs.mkdirSync(aiShop, { recursive: true });
  fs.writeFileSync(path.join(aiShop, 'index.html'), '<html lang="es"><head><title>Tienda Luna</title><meta name="description" content="Tienda lunar."></head><body><nav><a href="index.html">Inicio</a><a href="productos.html">Productos</a><a href="logout.html">Salir</a></nav><article><h1>Cohete KLick — 99 €</h1><p>Un producto.</p></article></body></html>');
  run([path.join(ROOT, 'scripts/ai-ready.js'), aiShop, '--speculation', '--url=https://example.com']);
  const shopSchema = read(path.join(aiShop, 'structured-data.json'));
  ok(shopSchema.includes('BlogPosting'), 'JSON-LD: BlogPosting en artículo');
  ok(shopSchema.includes('"Product"') && shopSchema.includes('"price": "99"'), 'JSON-LD: Product con precio real extraído');
  const shopLlms = read(path.join(aiShop, 'llms.txt'));
  ok(!shopLlms.includes('logout.html'), 'llms.txt curado: excluye rutas utilitarias/sensibles');
  run([path.join(ROOT, 'scripts/ai-ready.js'), aiShop, '--speculation']);
  const shopHtml = read(path.join(aiShop, 'index.html'));
  ok(shopHtml.includes('speculationrules') && shopHtml.includes('/*logout*') && shopHtml.includes('"not"'), 'Speculation: exclusiones obligatorias presentes');
  ok(shopHtml.includes('"prerender"') && !shopHtml.includes('"href_matches": "/logout.html"'), 'Speculation: prerender solo navegación principal (sin logout)');
  const aiMulti = path.join(TMP, 'ai-multi'); fs.mkdirSync(aiMulti, { recursive: true });
  fs.writeFileSync(path.join(aiMulti, 'index.html'), '<html lang="es"><head><title>BarStudio</title><meta name="description" content="Baile y música."></head><body><nav><a href="articulo.html">Blog</a><a href="tienda.html">Tienda</a><a href="logout.html">Salir</a></nav><h1>BarStudio</h1></body></html>');
  fs.writeFileSync(path.join(aiMulti, 'articulo.html'), '<html lang="es"><head><title>Cómo empezar a bailar</title><meta property="og:type" content="article"></head><body><article><h1>Cómo empezar a bailar</h1><p>Guía.</p></article></body></html>');
  fs.writeFileSync(path.join(aiMulti, 'tienda.html'), '<html lang="es"><head><title>Pack iniciado</title></head><body><h1>Pack iniciado</h1><p>29,90 €</p></body></html>');
  fs.writeFileSync(path.join(aiMulti, 'logout.html'), '<html lang="es"><head><title>Salir</title></head><body><h1>Salir</h1></body></html>');
  run([path.join(ROOT, 'scripts/ai-ready.js'), aiMulti, '--inject', '--url=https://barstudio.test']);
  ok(read(path.join(aiMulti, 'articulo.html')).includes('BlogPosting'), 'JSON-LD por página: BlogPosting en el artículo (subpágina)');
  ok(read(path.join(aiMulti, 'tienda.html')).includes('"Product"') && read(path.join(aiMulti, 'tienda.html')).includes('"price": "29.90"'), 'JSON-LD por página: Product con precio real en la tienda (subpágina)');
  ok(!read(path.join(aiMulti, 'logout.html')).includes('application/ld+json'), 'JSON-LD por página: rutas sensibles sin schema');
  const aiScaf = path.join(TMP, 'ai-scaf');
  run([path.join(ROOT, 'scripts/scaffold.js'), 'tienda', aiScaf, '--ai-ready']);
  ok(exists(path.join(aiScaf, 'llms.txt')) && read(path.join(aiScaf, 'index.html')).includes('application/ld+json'), 'scaffold --ai-ready: llms.txt + JSON-LD incluidos');
  const aiBad = path.join(TMP, 'ai-bad'); fs.mkdirSync(aiBad, { recursive: true });
  fs.writeFileSync(path.join(aiBad, 'index.html'), '<html lang="es"><head><title>Rota</title><script type="application/ld+json">{roto</script><script type="speculationrules">{"prerender":[{"source":"document","where":{"href_matches":"/*"}}]}</script></head><body><main><h1>Rota</h1></main></body></html>');
  run([path.join(ROOT, 'scripts/audit.js'), aiBad, '--out', path.join(TMP, 'inf-aibad')]);
  const aiBadMsgs = JSON.parse(read(path.join(TMP, 'inf-aibad.json'))).results.flatMap((x) => x.issues.map((i) => i.message)).join('\n');
  ok(/JSON-LD mal formado/.test(aiBadMsgs), 'auditor: detecta JSON-LD mal formado');
  ok(/Prerender sin exclusiones|apuntan a rutas sensibles/.test(aiBadMsgs), 'auditor: detecta prerender sin exclusiones');

  // ---------- 10. Verificador de enlaces ----------
  section('🔗 10 · Verificador de enlaces');
  const lkDir = path.join(TMP, 'linkcheck'); fs.mkdirSync(path.join(lkDir, 'sub'), { recursive: true });
  fs.writeFileSync(path.join(lkDir, 'ok.png'), '');
  fs.writeFileSync(path.join(lkDir, 'exist.html'), '<html lang="es"><head><title>Existe</title></head><body><h1>Existe</h1></body></html>');
  fs.writeFileSync(path.join(lkDir, 'abs.html'), '<html lang="es"><head><title>Abs</title></head><body><h1>Abs</h1></body></html>');
  fs.writeFileSync(path.join(lkDir, 'sub', 'index.html'), '<html lang="es"><head><title>Sub</title></head><body><h1>Sub</h1></body></html>');
  fs.writeFileSync(path.join(lkDir, 'index.html'), `<html lang="es"><head><title>Links</title></head><body><h1 id="seccion">Links</h1>
<a href="exist.html">ok</a> <a href="missing.html">roto</a> <a href="#seccion">ancla ok</a> <a href="#fantasma">ancla rota</a>
<a href="/abs.html">absoluto</a> <a href="sub/">carpeta</a> <a href="https://example.com">ext</a> <a href="http://example.com/x">inseguro</a>
<a href="https://example.com" target="_blank">sin rel</a> <a href="https://example.com" target="_blank" rel="noopener">con rel</a>
<a href="mailto:hola@ejemplo.com">mail</a> <img src="ok.png" alt="ok"> <img src="gone.png" alt="roto">
<form action="enviar.php"><button>Enviar</button></form></body></html>`);
  const lkRun = run([path.join(ROOT, 'scripts/link-check.js'), lkDir, '--out', path.join(TMP, 'inf-links')]);
  const lk = JSON.parse(read(path.join(TMP, 'inf-links.json')));
  ok(lkRun.status === 1 && lk.broken === 4, `link-check detecta 4 rotos y sale con código 1 (rotos=${lk.broken})`);
  ok(lk.warnings === 3, `link-check: 3 avisos (http + noopener + ruta absoluta), hay ${lk.warnings}`);
  const lkCleanDir = path.join(TMP, 'linkcheck-clean'); fs.mkdirSync(lkCleanDir, { recursive: true });
  fs.writeFileSync(path.join(lkCleanDir, 'index.html'), '<html lang="es"><head><title>Limpio</title></head><body><a href="https://example.com" target="_blank" rel="noopener">ok</a></body></html>');
  const lkClean = run([path.join(ROOT, 'scripts/link-check.js'), lkCleanDir]);
  ok(lkClean.status === 0 && lkClean.out.includes('Sin enlaces rotos'), 'link-check en web limpia: exit 0 sin rotos');
  const lkDry = run([path.join(ROOT, 'scripts/link-check.js'), lkDir, '--dry-run']);
  ok(lkDry.status === 0 && lkDry.out.includes('Dry-run'), 'link-check --dry-run no comprueba ni falla');
  const webLinks = read(path.join(ROOT, 'index.html')) + read(path.join(ROOT, 'js/app.js'));
  ok(webLinks.includes('panel-links') && webLinks.includes('10 · Enlaces'), 'web: pestaña y panel del módulo 10 presentes');
  ok(read(path.join(ROOT, 'README.md')).includes('link-check.js'), 'README: módulo 10 documentado');
  const lk2Dir = path.join(TMP, 'linkcheck2'); fs.mkdirSync(lk2Dir, { recursive: true });
  fs.writeFileSync(path.join(lk2Dir, '.env'), 'SECRET=1');
  fs.writeFileSync(path.join(lk2Dir, 'clave.key'), 'fake');
  fs.writeFileSync(path.join(lk2Dir, 'index.html'), '<html lang="es"><head><title>L2</title></head><body><h1 id="x">X</h1><a href="javascript:void(0)">j</a><a href="data:text/html;base64,QQ==">d</a><img src="data:image/png;base64,QQ==" alt="i"><script src="https://cdn.example.com/lib.js"></script><script src="https://cdn.example.com/ok.js" integrity="sha384-abc" crossorigin="anonymous"></script><a href="https://example.com" target="_blank">nr</a></body></html>');
  const lk2Run = run([path.join(ROOT, 'scripts/link-check.js'), lk2Dir, '--out', path.join(TMP, 'inf-links2')]);
  const lk2 = JSON.parse(read(path.join(TMP, 'inf-links2.json')));
  ok(lk2Run.status === 0 && lk2.broken === 0 && lk2.warnings === 6 && lk2.sensitive.length === 2, `link-check v2: js/data/SRI/noopener + 2 sensibles = 6 avisos, exit 0 (avisos=${lk2.warnings}, sensibles=${lk2.sensitive.length})`);
  const lk2Strict = run([path.join(ROOT, 'scripts/link-check.js'), lk2Dir, '--strict']);
  ok(lk2Strict.status === 1, 'link-check --strict: los avisos también hacen fallar (exit 1)');
  const lk2Json = run([path.join(ROOT, 'scripts/link-check.js'), lk2Dir, '--json']);
  ok(lk2Json.status === 0 && JSON.parse(lk2Json.out).warnings === 6, 'link-check --json: JSON por stdout parseable');
  const lk4Dir = path.join(TMP, 'linkcheck4'); fs.mkdirSync(lk4Dir, { recursive: true });
  fs.writeFileSync(path.join(lk4Dir, 'abs.html'), '<html lang="es"><head><title>A</title></head><body><h1>A</h1></body></html>');
  fs.writeFileSync(path.join(lk4Dir, 'index.html'), '<html lang="es"><head><title>B</title></head><body><a href="/base/abs.html">abs</a></body></html>');
  const lk4NoBase = run([path.join(ROOT, 'scripts/link-check.js'), lk4Dir, '--out', path.join(TMP, 'inf-links4')]);
  const lk4 = JSON.parse(read(path.join(TMP, 'inf-links4.json')));
  ok(lk4NoBase.status === 1 && lk4.broken === 1, 'ruta absoluta sin --base: se marca rota (apunta fuera del proyecto)');
  const lk4Base = run([path.join(ROOT, 'scripts/link-check.js'), lk4Dir, '--base=/base']);
  ok(lk4Base.status === 0, 'ruta absoluta con --base=/base: resuelve y pasa');
  const srv = require('http').createServer((req, res) => {
    if (req.url === '/ok') { res.writeHead(200); res.end('ok'); }
    else if (req.url === '/gone') { res.writeHead(404); res.end(); }
    else if (req.url === '/blocked') { res.writeHead(403); res.end(); }
    else { res.writeHead(500); res.end(); }
  });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const lk3Dir = path.join(TMP, 'linkcheck3'); fs.mkdirSync(lk3Dir, { recursive: true });
  const lkPort = srv.address().port;
  fs.writeFileSync(path.join(lk3Dir, 'index.html'), `<html lang="es"><head><title>E</title></head><body><a href="http://127.0.0.1:${lkPort}/ok">ok</a> <a href="http://127.0.0.1:${lkPort}/gone">gone</a> <a href="http://127.0.0.1:${lkPort}/blocked">blocked</a></body></html>`);
  const lk3Run = await runAsync([path.join(ROOT, 'scripts/link-check.js'), lk3Dir, '--external', '--out', path.join(TMP, 'inf-links3')]);
  srv.close();
  const lk3 = JSON.parse(read(path.join(TMP, 'inf-links3.json')));
  ok(lk3Run.status === 1 && lk3.broken === 1 && lk3.externalChecked === 3, `link-check --external: 404 roto, 403 aviso cauteloso (rotos=${lk3.broken}, comprobados=${lk3.externalChecked})`);

  // ---------- 11. Sitemap y robots.txt ----------
  section('🗺️ 11 · Sitemap y robots.txt');
  const seoDir = path.join(TMP, 'seo-site'); fs.mkdirSync(path.join(seoDir, 'sub'), { recursive: true });
  const mkPage = (rel) => fs.writeFileSync(path.join(seoDir, rel), `<html lang="es"><head><title>${rel}</title></head><body><h1>${rel}</h1></body></html>`);
  mkPage('index.html'); mkPage('blog.html'); mkPage(path.join('sub', 'index.html'));
  mkPage('404.html'); mkPage('informe-cliente.html'); mkPage('admin.html'); mkPage('login.html'); mkPage('carrito.html'); mkPage('extra.html');
  const seoRun = run([path.join(ROOT, 'scripts/seo-files.js'), seoDir, '--url=https://demo.local']);
  const sitemap = read(path.join(seoDir, 'sitemap.xml'));
  const robots = read(path.join(seoDir, 'robots.txt'));
  ok(seoRun.status === 0 && sitemap.startsWith('<?xml') && sitemap.includes('<loc>https://demo.local/</loc>') && sitemap.includes('<loc>https://demo.local/blog.html</loc>') && sitemap.includes('<loc>https://demo.local/sub/</loc>'), 'sitemap: URLs normalizadas (raíz, página y subcarpeta)');
  const blogMtime = fs.statSync(path.join(seoDir, 'blog.html')).mtime.toISOString().slice(0, 10);
  ok(sitemap.includes(`<lastmod>${blogMtime}</lastmod>`), 'sitemap: lastmod con la fecha real del archivo');
  ok(!sitemap.includes('404.html') && !sitemap.includes('informe-cliente') && !sitemap.includes('admin.html') && !sitemap.includes('login.html') && !sitemap.includes('carrito.html'), 'sitemap: excluye 404, informes y rutas sensibles');
  ok(robots.includes('Sitemap: https://demo.local/sitemap.xml'), 'robots: línea Sitemap coherente con la URL canónica');
  ok(robots.includes('User-agent: *') && robots.includes('Allow: /') && robots.includes('Disallow: /admin/'), 'robots: base Allow + Disallow de sensibles');
  const seoInfDir = path.join(TMP, 'seo-infer'); fs.mkdirSync(seoInfDir, { recursive: true });
  fs.writeFileSync(path.join(seoInfDir, 'index.html'), '<html lang="es"><head><title>I</title></head><body><h1>I</h1></body></html>');
  fs.writeFileSync(path.join(seoInfDir, 'structured-data.json'), JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', url: 'https://inferida.test/' }] }));
  const seoInf = run([path.join(ROOT, 'scripts/seo-files.js'), seoInfDir]);
  ok(seoInf.status === 0 && read(path.join(seoInfDir, 'sitemap.xml')).includes('<loc>https://inferida.test/</loc>'), 'URL inferida de structured-data.json sin --url');
  const seoLlmsDir = path.join(TMP, 'seo-llms'); fs.mkdirSync(seoLlmsDir, { recursive: true });
  fs.writeFileSync(path.join(seoLlmsDir, 'index.html'), '<html lang="es"><head><title>I</title></head><body><h1>I</h1></body></html>');
  fs.writeFileSync(path.join(seoLlmsDir, 'llms.txt'), '# Sitio\n\n> Desc.\n\nURL: https://desde-llms.test/\n');
  const seoLlms = run([path.join(ROOT, 'scripts/seo-files.js'), seoLlmsDir]);
  ok(seoLlms.status === 0 && read(path.join(seoLlmsDir, 'robots.txt')).includes('Sitemap: https://desde-llms.test/sitemap.xml'), 'URL inferida de llms.txt sin --url');
  const seoNoDir = path.join(TMP, 'seo-nourl'); fs.mkdirSync(seoNoDir, { recursive: true });
  fs.writeFileSync(path.join(seoNoDir, 'index.html'), '<html lang="es"><head><title>I</title></head><body><h1>I</h1></body></html>');
  const seoNo = run([path.join(ROOT, 'scripts/seo-files.js'), seoNoDir]);
  ok(seoNo.status === 1 && seoNo.out.includes('--url='), 'sin URL ni ficheros del módulo 9: error claro pidiendo --url');
  const seoDryDir = path.join(TMP, 'seo-dry'); fs.mkdirSync(seoDryDir, { recursive: true });
  fs.writeFileSync(path.join(seoDryDir, 'index.html'), '<html lang="es"><head><title>D</title></head><body><h1>D</h1></body></html>');
  const seoDry = run([path.join(ROOT, 'scripts/seo-files.js'), seoDryDir, '--url=https://demo.local', '--dry-run']);
  ok(seoDry.status === 0 && seoDry.out.includes('Dry-run') && !exists(path.join(seoDryDir, 'sitemap.xml')) && !exists(path.join(seoDryDir, 'robots.txt')), '--dry-run previsualiza sin escribir archivos');
  const seoEx = run([path.join(ROOT, 'scripts/seo-files.js'), seoDir, '--url=https://demo.local', '--exclude=extra']);
  ok(seoEx.status === 0 && !read(path.join(seoDir, 'sitemap.xml')).includes('extra.html'), '--exclude elimina páginas extra del sitemap');
  const webSeo = read(path.join(ROOT, 'index.html'));
  ok(webSeo.includes('panel-seo') && webSeo.includes('11 · SEO'), 'web: pestaña y panel del módulo 11 presentes');
  ok(read(path.join(ROOT, 'README.md')).includes('seo-files.js'), 'README: módulo 11 documentado');

  // ---------- Módulo 12: paquete de entrega ----------
  section('📦 12 · Paquete de entrega');
  const zipMap = (file) => {
    const buf = fs.readFileSync(file); const map = {}; let off = 0;
    while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
      const comp = buf.readUInt32LE(off + 18), nl = buf.readUInt16LE(off + 26), xl = buf.readUInt16LE(off + 28);
      map[buf.toString('utf8', off + 30, off + 30 + nl)] = buf.subarray(off + 30 + nl + xl, off + 30 + nl + xl + comp);
      off += 30 + nl + xl + comp;
    }
    return map;
  };
  const mkGood = (name) => {
    const d = path.join(TMP, name);
    const sc = run([path.join(ROOT, 'scripts/scaffold.js'), 'tienda', d, '--ai-ready']);
    if (sc.status !== 0) throw new Error('scaffold para bundle falló: ' + sc.out);
    fs.writeFileSync(path.join(d, '.env'), 'SECRETO=12345\n');
    return d;
  };
  const goodDir = mkGood('bundle-good');
  const goodZip = path.join(TMP, 'good-bundle.zip');
  const bundleDry = run([path.join(ROOT, 'scripts/bundle.js'), goodDir, '--url=https://demo.local', '--dry-run', '--out=' + goodZip]);
  ok(bundleDry.status === 0 && bundleDry.out.includes('Dry-run') && !exists(goodZip), '--dry-run evalúa puertas sin escribir el ZIP');
  const bundleFull = run([path.join(ROOT, 'scripts/bundle.js'), goodDir, '--url=https://demo.local', '--out=' + goodZip]);
  ok(bundleFull.status === 0 && exists(goodZip), 'bundle completo genera el ZIP (exit 0)');
  const bundleEntries = exists(goodZip) ? zipMap(goodZip) : {};
  ok(['index.html', '404.html', 'llms.txt', 'structured-data.json', 'sitemap.xml', 'robots.txt', 'informe-cliente.html', 'bundle-report.json'].every((n) => bundleEntries[n]), 'el ZIP incluye proyecto + llms + sitemap/robots + informe + reporte');
  ok(!bundleEntries['.env'] && bundleFull.out.includes('Excluidos'), 'el ZIP excluye .env (sensible) y lo avisa');
  let bundleReport = null;
  try { bundleReport = JSON.parse(bundleEntries['bundle-report.json'].toString('utf8')); } catch { /* se marca abajo */ }
  ok(bundleReport && bundleReport.steps && bundleReport.steps.audit.score >= 50 && bundleReport.steps.links.ok, 'bundle-report.json: puertas audit/enlaces en verde');
  const badBundleDir = path.join(TMP, 'bundle-bad'); fs.mkdirSync(badBundleDir, { recursive: true });
  fs.writeFileSync(path.join(badBundleDir, 'index.html'), '<html><head><title>x</title><script src="app.js"></script></head><body><a href="fantasma.html">ir</a><img src="foto.jpg"><div onclick="hacer()">pulsa</div></body></html>');
  const badZip = path.join(TMP, 'bad-bundle.zip');
  const gated = run([path.join(ROOT, 'scripts/bundle.js'), badBundleDir, '--out=' + badZip]);
  ok(gated.status === 1 && !exists(badZip), 'puerta cerrada: proyecto roto → exit 1 sin ZIP');
  const forced = run([path.join(ROOT, 'scripts/bundle.js'), badBundleDir, '--force', '--out=' + badZip]);
  ok(forced.status === 0 && exists(badZip), '--force empaqueta pese a la puerta en rojo');
  const skipDir = mkGood('bundle-skip');
  const skipZip = path.join(TMP, 'skip-bundle.zip');
  const skipped = run([path.join(ROOT, 'scripts/bundle.js'), skipDir, '--url=https://demo.local', '--skip=report', '--out=' + skipZip]);
  ok(skipped.status === 0 && exists(skipZip) && !zipMap(skipZip)['informe-cliente.html'], '--skip=report: el ZIP no incluye informe de cliente');
  const bundleNoDir = run([path.join(ROOT, 'scripts/bundle.js'), path.join(TMP, 'no-existe-bundle')]);
  ok(bundleNoDir.status === 1 && bundleNoDir.out.includes('No se encontró la carpeta'), 'carpeta inexistente: error claro sin stack trace');
  const webBundle = read(path.join(ROOT, 'index.html'));
  ok(webBundle.includes('panel-bundle') && webBundle.includes('12 · Paquete'), 'web: pestaña y panel del módulo 12 presentes');
  ok(read(path.join(ROOT, 'README.md')).includes('bundle.js'), 'README: módulo 12 documentado');

  // ---------- Módulo 13: comparativa y frescura ----------
  section('📊 13 · Comparativa y frescura');
  const diffOld = path.join(TMP, 'audit-old.json');
  const diffNew = path.join(TMP, 'audit-new.json');
  fs.writeFileSync(diffOld, JSON.stringify({
    generatedAt: '2026-11-01T10:00:00.000Z', pages: 1, score: 60,
    summary: { accesibilidad: 2, rendimiento: 0, seo: 1, 'buenas-practicas': 0 },
    results: [{ file: '/tmp/proy/index.html', bytes: 100, issues: [
      { category: 'accesibilidad', message: 'Imagen sin atributo alt: <img src="a.jpg">' },
      { category: 'accesibilidad', message: 'Imagen sin atributo alt: <img src="b.jpg">' },
      { category: 'seo', message: 'Falta la meta descripción.' },
    ] }],
  }));
  fs.writeFileSync(diffNew, JSON.stringify({
    generatedAt: '2026-12-01T10:00:00.000Z', pages: 1, score: 90,
    summary: { accesibilidad: 1, rendimiento: 0, seo: 2, 'buenas-practicas': 0 },
    results: [{ file: '/tmp/proy/index.html', bytes: 120, issues: [
      { category: 'accesibilidad', message: 'Imagen sin atributo alt: <img src="a.jpg">' },
      { category: 'seo', message: 'Falta la meta descripción.' },
      { category: 'seo', message: 'Falta el enlace canonical (rel="canonical").' },
    ] }],
  }));
  const diffRun = run([path.join(ROOT, 'scripts/audit-diff.js'), diffNew, diffOld]);
  ok(diffRun.status === 0 && diffRun.out.includes('60 → 90'), 'diff: variación de puntuación 60 → 90');
  ok(diffRun.out.includes('Resueltas (1)') && diffRun.out.includes('b.jpg') && diffRun.out.includes('Nuevas (1)') && diffRun.out.includes('canonical') && diffRun.out.includes('Persistentes (2)'), 'diff: resueltas/nuevas/persistentes bien clasificadas');
  ok(diffRun.out.includes('subió de 60 a 90'), 'diff: resumen para el cliente en lenguaje de negocio');
  const diffJsonRun = run([path.join(ROOT, 'scripts/audit-diff.js'), diffNew, diffOld, '--json']);
  let diffJson = null;
  try { diffJson = JSON.parse(diffJsonRun.out.slice(diffJsonRun.out.indexOf('{'))); } catch { /* se marca abajo */ }
  ok(diffJson && diffJson.scoreDelta === 30 && diffJson.resueltas.length === 1 && diffJson.nuevas.length === 1, '--json: informe parseable con scoreDelta');
  const diffSingle = run([path.join(ROOT, 'scripts/audit-diff.js'), diffNew]);
  ok(diffSingle.status === 0 && diffSingle.out.includes('Sin auditoría anterior'), 'sin informe anterior: aviso claro, no crashea');
  const diffMd = path.join(TMP, 'comparativa.md');
  const diffOutRun = run([path.join(ROOT, 'scripts/audit-diff.js'), diffNew, diffOld, '--out', diffMd]);
  ok(diffOutRun.status === 0 && exists(diffMd) && read(diffMd).includes('Comparativa de auditorías'), '--out genera informe Markdown');
  const freshDir = path.join(TMP, 'diff-fresh'); fs.mkdirSync(freshDir, { recursive: true });
  fs.writeFileSync(path.join(freshDir, 'index.html'), '<html lang="es"><head><title>Demo</title></head><body><h1>Demo</h1></body></html>');
  fs.writeFileSync(path.join(freshDir, 'sitemap.xml'), '<urlset></urlset>');
  fs.writeFileSync(path.join(freshDir, 'llms.txt'), '# Demo\n');
  const tenDaysAgo = new Date(Date.now() - 10 * 86400000);
  fs.utimesSync(path.join(freshDir, 'sitemap.xml'), tenDaysAgo, tenDaysAgo);
  const freshRun = run([path.join(ROOT, 'scripts/audit-diff.js'), diffNew, diffOld, '--carpeta', freshDir]);
  ok(freshRun.status === 0 && freshRun.out.includes('sitemap.xml') && freshRun.out.includes('desactualizado'), 'frescura: sitemap anterior a los cambios → desactualizado');
  ok(freshRun.out.includes('llms.txt') && freshRun.out.includes('fresco'), 'frescura: llms.txt reciente → fresco');
  const diffMissing = run([path.join(ROOT, 'scripts/audit-diff.js'), path.join(TMP, 'no-existe.json')]);
  ok(diffMissing.status === 1 && diffMissing.out.includes('No se pudo leer'), 'informe inexistente: error claro sin stack trace');
  const evoHtml = path.join(TMP, 'informe-evolucion.html');
  const evoRun = run([path.join(ROOT, 'scripts/report.js'), diffNew, evoHtml, diffOld]);
  ok(evoRun.status === 0 && exists(evoHtml) && read(evoHtml).includes('Evolución desde la auditoría anterior') && read(evoHtml).includes('60/100 → 90/100'), 'report.js: sección Evolución con la auditoría anterior');
  ok(webBundle.includes('panel-diff') && webBundle.includes('13 · Comparar'), 'web: pestaña y panel del módulo 13 presentes');
  const segAi = webBundle.slice(webBundle.indexOf('id="panel-ai"'), webBundle.indexOf('id="panel-links"'));
  ok(segAi.includes('</section>'), 'regresión: panel-ai se cierra antes de panel-links (sin anidamiento)');
  ok((webBundle.match(/id="panel-[a-z]+"/g) || []).length === 14, 'regresión: los 14 paneles existen al mismo nivel');
  ok(read(path.join(ROOT, 'README.md')).includes('audit-diff.js'), 'README: módulo 13 documentado');

  // ---------- Coherencia web ↔ CLI ----------
  section('🌐 Coherencia web ↔ CLI');
  const index = read(path.join(ROOT, 'index.html'));
  const readme = read(path.join(ROOT, 'README.md'));
  ok(index.includes('Activo (Pages + Cron)') && readme.includes('Activo (Pages + Cron)'), 'módulo 4: mismo estado en web y README');
  ok(!index.includes('>Nuevo<') && !index.includes('Validar en GitHub'), 'sin etiquetas “Nuevo/Validar” en la portada');

  console.log(`\n${'═'.repeat(52)}`);
  console.log(`Resultado: ${passed} ✔ · ${failed} ✘`);
  if (failures.length) { console.log('Fallos:\n' + failures.map((f) => ` - ${f}`).join('\n')); }
  console.log(`Artefactos de prueba en: ${TMP}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error('Error fatal en las pruebas:', e); process.exit(1); });
