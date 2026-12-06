// Módulo 5: Generador de componentes
// Uso: node scripts/component.js <NombrePascalCase>
const fs = require('fs');
const path = require('path');

const [, , name] = process.argv;

if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
  console.error('Uso: node scripts/component.js <NombrePascalCase>  (ej.: TarjetaProducto)');
  process.exit(1);
}

const cls = name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
const root = path.join('components', name);
if (fs.existsSync(root)) {
  console.error(`El componente "${name}" ya existe en ${root}. Elige otro nombre.`);
  process.exit(1);
}

const files = {
  [`${name}.html`]: `<article class="${cls}">
  <h3>Título</h3>
  <p>Texto del componente ${name}.</p>
  <button>Acción</button>
</article>
`,
  [`${cls}.css`]: `.${cls} {
  font-family: system-ui, sans-serif;
  background: #141034;
  color: #e8e6ff;
  border: 1px solid #22d3ee;
  border-radius: 16px;
  padding: 1.2rem;
}
.${cls} button {
  background: linear-gradient(90deg, #22d3ee, #f472b6);
  border: 0;
  border-radius: 999px;
  padding: 0.55rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}
`,
  [`${name}.js`]: `// ${name} — generado por Urukais KLick
document.querySelector('.${cls}')?.addEventListener('click', () => console.log('⚡ ${name} pulsado'));
`,
};

for (const [file, content] of Object.entries(files)) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

console.log(`✔ Componente "${name}" creado en ${root} (${name}.html, ${cls}.css, ${name}.js)`);
