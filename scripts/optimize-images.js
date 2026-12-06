// Módulo 3: Optimizador de imágenes
// Uso: node scripts/optimize-images.js <entrada> <salida>
// Requiere sharp: npm install
const fs = require('fs');
const path = require('path');

const [, , input = 'assets/img', output = 'dist/img'] = process.argv;
const WIDTHS = [480, 800, 1200];
const FORMATS = ['webp', 'avif'];

async function run() {
  let sharp;
  try {
    sharp = require('sharp');
  } catch {
    console.error('Falta sharp. Ejecuta: npm install');
    process.exit(1);
  }

  fs.mkdirSync(output, { recursive: true });
  const files = fs.readdirSync(input).filter((f) => /\.(jpe?g|png)$/i.test(f));
  let count = 0;

  for (const file of files) {
    const base = path.parse(file).name;
    const src = path.join(input, file);
    for (const w of WIDTHS) {
      for (const fmt of FORMATS) {
        // sharp elimina los metadatos por defecto: no usamos withMetadata()
        const dest = path.join(output, `${base}-${w}.${fmt}`);
        await sharp(src).resize({ width: w, withoutEnlargement: true })[fmt]({ quality: 75 }).toFile(dest);
        count++;
      }
    }
  }
  console.log(`✔ ${count} imagen(es) generadas en ${output}`);
}

run();
