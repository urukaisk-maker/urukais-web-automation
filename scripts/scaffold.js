// Módulo 1: Generador de proyectos
// Uso: node scripts/scaffold.js <landing|portafolio|tienda|blog> <nombre>
const fs = require('fs');
const path = require('path');

const TYPES = ['landing', 'portafolio', 'tienda', 'blog'];
const { checkNode } = require('./lib/check-env');
checkNode();
const [, , type, name] = process.argv;
const FLAGS = process.argv.slice(4);
const dryRun = FLAGS.includes('--dry-run');
const aiReady = FLAGS.includes('--ai-ready');

if (!TYPES.includes(type) || !name) {
  console.error(`Uso: node scripts/scaffold.js <${TYPES.join('|')}> <nombre> [--docker] [--git] [--ai-ready] [--dry-run]`);
  process.exit(1);
}

const root = path.resolve(name);
const displayName = path.basename(root) || name;
if (dryRun) {
  console.log(`🔍 Dry-run: se crearían estos archivos en ${root} (sin escribir nada):`);
  for (const f of ['index.html','css/styles.css','js/main.js','.editorconfig','.prettierrc.json','.gitignore','.github/workflows/deploy.yml','404.html','manifest.webmanifest','README.md']) console.log('  +', f);
if (FLAGS.includes('--docker')) { console.log('  + Dockerfile'); console.log('  + nginx.conf'); }
  if (aiReady) { console.log('  + llms.txt'); console.log('  + structured-data.json'); console.log('  (index.html con JSON-LD + Speculation Rules)'); }
  if (FLAGS.includes('--git')) console.log('  (además: git init en la carpeta)');
  process.exit(0);
}
if (fs.existsSync(root)) {
  console.error(`La carpeta "${name}" ya existe.`);
  process.exit(1);
}

const titles = { landing: 'Página de aterrizaje', portafolio: 'Portafolio', tienda: 'Tienda', blog: 'Blog' };

const files = {
  'index.html': `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${titles[type]} de ${displayName}">
  <meta name="theme-color" content="#0b1026">
  <meta property="og:title" content="${displayName} | ${titles[type]}">
  <meta property="og:description" content="${titles[type]} de ${displayName}">
  <meta property="og:type" content="website">
  <title>${displayName} | ${titles[type]}</title>
  <link rel="canonical" href="index.html">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>">
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <a class="skip-link" href="#contenido">Saltar al contenido</a>
  <header>
    <nav aria-label="Principal"><a href="index.html">Inicio</a></nav>
    <h1>${displayName}</h1>
  </header>
  <main id="contenido"><section><h2>Bienvenido</h2><p>${titles[type]} de ${displayName}.</p></section></main>
  <footer><small>© ${displayName} · Hecho con Urukais KLick ⚡</small></footer>
  <script src="js/main.js" defer></script>
</body>
</html>
`,
  'css/styles.css': `:root { --color-primary: #1d4ed8; --color-text: #111827; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: var(--color-text); }
main { max-width: 960px; margin: 0 auto; padding: 2rem 1rem; }
.skip-link { position: absolute; left: -9999px; top: auto; width: 1px; height: 1px; overflow: hidden; }
.skip-link:focus { position: static; width: auto; height: auto; }
`,
  'js/main.js': `document.addEventListener('DOMContentLoaded', () => {});
`,
  '.editorconfig': `root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
`,
  '.prettierrc.json': `{
  "singleQuote": true,
  "semi": true,
  "printWidth": 100
}
`,
  '.gitignore': `node_modules/
.env
dist/
`,
  '.github/workflows/deploy.yml': `name: Calidad y despliegue
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  calidad:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: node ../scripts/audit.js . --out informe
  publicar:
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    needs: calidad
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.despliegue.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/upload-pages-artifact@v3
        with: { path: '.' }
      - id: despliegue
        uses: actions/deploy-pages@v4
`,
  '404.html': `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Página no encontrada en ${displayName}">
  <meta name="theme-color" content="#0b1026">
  <title>Página no encontrada — ${displayName}</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>">
</head>
<body style="font-family:system-ui;text-align:center;padding:4rem">
  <a class="skip-link" href="#contenido">Saltar al contenido</a>
  <header><nav aria-label="Principal"><a href="index.html">Inicio</a></nav></header>
  <main id="contenido">
    <h1>🛸 404 — perdido en el espacio</h1>
    <p>Esta página no existe.</p>
    <p><a href="index.html">Volver al inicio</a></p>
  </main>
  <footer><small>© ${displayName} · Hecho con Urukais KLick ⚡</small></footer>
</body>
</html>
`,
  'manifest.webmanifest': `{
  "name": "${displayName}",
  "short_name": "${displayName}",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#07051a",
  "theme_color": "#22d3ee"
}
`,
  'README.md': `# ${displayName}

${titles[type]} generada con Urukais KLick.

## Checklist Core Web Vitals 2026
- [ ] Hero en AVIF/WebP, sin loading="lazy", con fetchpriority="high" (LCP ≤ 2,5s)
- [ ] width/height en todas las imágenes (CLS ≤ 0,1)
- [ ] JS total < 200KB comprimido, scripts con defer (INP ≤ 200ms)
- [ ] Imágenes bajo el fold con loading="lazy" y srcset responsive

## Despliegue
Push a main con el workflow de arriba + Settings → Pages → Source → GitHub Actions.
`,
};

if (FLAGS.includes('--docker')) {
  files['Dockerfile'] = `FROM nginx:alpine\nCOPY . /usr/share/nginx/html\nCOPY nginx.conf /etc/nginx/conf.d/default.conf\nEXPOSE 80\n`;
  files['nginx.conf'] = `server { listen 80; root /usr/share/nginx/html; index index.html;\n  location / { try_files $uri $uri/ /404.html; }\n}\n`;
}
if (aiReady) {
  files['llms.txt'] = `# ${displayName}\n\n> ${titles[type]} generada con Urukais KLick.\n\n## Páginas principales\n- [Inicio](index.html)\n\n## Sobre esta guía\n- Generado con Urukais KLick (scaffold --ai-ready).\n`;
  files['structured-data.json'] = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: displayName, description: `${titles[type]} de ${displayName}`, inLanguage: 'es' }, null, 2);
  const ld = `<script type="application/ld+json">\n${files['structured-data.json']}\n</script>`;
  const spec = `<script type="speculationrules">\n{"prefetch":[{"source":"document","where":{"and":[{"href_matches":"/*"},{"not":[{"href_matches":"/api/*"},{"href_matches":"/*logout*"},{"href_matches":"/*login*"},{"href_matches":"/*cart*"},{"href_matches":"/*checkout*"}]}]}}]}\n</script>`;
  files['index.html'] = files['index.html'].replace('</head>', `${ld}\n${spec}\n</head>`);
}
for (const [file, content] of Object.entries(files)) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

if (FLAGS.includes('--git')) {
  try { require('child_process').execSync('git init -q', { cwd: root }); console.log('🌿 git init ejecutado'); }
  catch { console.error('⚠️  No se pudo ejecutar git init (¿git instalado?)'); }
}
console.log(`✔ Proyecto "${name}" (${type}) creado en ${root}`);
