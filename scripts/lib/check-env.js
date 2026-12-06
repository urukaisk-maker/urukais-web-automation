// Chequeo previo de entorno — compartido por todos los scripts de Urukais KLick
const { execSync } = require('child_process');

function checkNode(min = 18) {
  const major = parseInt(process.versions.node, 10);
  if (major < min) {
    console.error(`❌ Node.js ${min}+ requerido (tienes v${process.version}). Actualízalo desde https://nodejs.org`);
    process.exit(1);
  }
  return major;
}

function checkSharp() {
  try {
    require.resolve('sharp');
    return true;
  } catch {
    console.error('❌ Falta el paquete "sharp". Ejecuta primero: npm install');
    return false;
  }
}

function checkGh() {
  try {
    execSync('gh --version', { stdio: 'ignore' });
    return true;
  } catch {
    console.error('⚠️  GitHub CLI (gh) no encontrado: se omiten funciones que lo necesitan. Instálalo con: sudo pacman -S github-cli (Garuda) o desde https://cli.github.com');
    return false;
  }
}

module.exports = { checkNode, checkSharp, checkGh };
