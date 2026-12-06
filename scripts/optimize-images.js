// Módulo 3: Optimizador de imágenes
// Uso: node scripts/optimize-images.js <entrada> <salida>
// Requiere sharp: npm install
const fs = require('fs');
const path = require('path');

const { checkNode, checkSharp } = require('./lib/check-env');
checkNode();
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [input = 'assets/img', output = 'dist/img'] = positional;
const flagVal = (name, def) => { const f = process.argv.find((a) => a.startsWith(name + '=')); return f ? f.split('=')[1] : def; };
const QUALITY = Math.min(100, Math.max(1, Number(flagVal('--quality', 75)) || 75));
const WIDTHS = flagVal('--widths', '480,800,1200').split(',').map(Number).filter((n) => n > 0);
const FORMATS = flagVal('--formats', 'webp,avif').split(',').map((s) => s.trim().toLowerCase()).filter((s) => ['webp','avif','jpeg','png'].includes(s));

async function run() {
  if (!checkSharp()) process.exit(1);
  let sharp;
  try { sharp = require('sharp'); } catch { process.exit(1); }

  fs.mkdirSync(output, { recursive: true });
  const files = fs.readdirSync(input).filter((f) => /\.(jpe?g|png)$/i.test(f));
  let count = 0;
  const report = [];

  for (const file of files) {
    const base = path.parse(file).name;
    const src = path.join(input, file);
    for (const w of WIDTHS) {
      for (const fmt of FORMATS) {
        // sharp elimina los metadatos por defecto: no usamos withMetadata()
        const dest = path.join(output, `${base}-${w}.${fmt}`);
        await sharp(src).resize({ width: w, withoutEnlargement: true })[fmt]({ quality: QUALITY }).toFile(dest);
        count++;
        report.push({ file, variant: `${base}-${w}.${fmt}`, bytes: fs.statSync(dest).size });
      }
    }
  }
  fs.writeFileSync(path.join(output, 'optimization-report.json'), JSON.stringify(report, null, 2));
  const total = report.reduce((a, r) => a + r.bytes, 0);
  console.log(`✔ ${count} imagen(es) generadas en ${output} (${(total / 1024).toFixed(0)} KB en total) → optimization-report.json`);
}

run();
