// Carga sencilla de .env (sin dependencias): busca ./.env y ../.env (raíz del repo)
// Las variables ya definidas en la terminal tienen prioridad.
const fs = require('fs');
const path = require('path');

function loadEnv() {
  const candidates = [path.join(process.cwd(), '.env'), path.join(__dirname, '..', '..', '.env')];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const key = m[1];
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      if (process.env[key] === undefined) process.env[key] = val;
    }
    break; // solo el primer .env encontrado
  }
}

module.exports = { loadEnv };
