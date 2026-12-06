# 🐧 Urukais KLick en Garuda Linux — descarga y despliegue

> Repo correcto: **https://github.com/urukaisk-maker/urukais-web-automation**
> Guía para descargar, instalar y desplegar en un PC con **Garuda Linux** (base Arch).

---

## A) Descarga directa + script automático ⭐

1. Descarga **`urukais-web-automation-garuda.zip`** (o `.tar.gz`) y descomprímelo:

   ```bash
   unzip urukais-web-automation-garuda.zip   # o: tar -xzf urukais-web-automation-garuda.tar.gz
   cd urukais-web-automation
   ```

2. Dale permiso y ejecútalo:

   ```bash
   chmod +x instalar-garuda.sh
   ./instalar-garuda.sh
   ```

   El script hace todo solo:
   - 📦 Instala `git`, `nodejs`, `npm`, `base-devel` y `python` con `pacman`
   - 📦 Ejecuta `npm install` (incluye `sharp` para el optimizador por terminal)
   - 🖥️ Crea el acceso directo «⚡ Urukais KLick» en el menú de aplicaciones
   - 🌐 Arranca la web en **http://localhost:3000** y abre el navegador

3. Opciones útiles:

   ```bash
   ./instalar-garuda.sh --servicio   # servicio systemd: arranca solo al iniciar Garuda
   ./instalar-garuda.sh --no-abrir   # instalar sin abrir el navegador
   ```

   Con `--servicio` lo controlas con: `systemctl --user status|stop|restart urukais-klick`

## B) Instalación manual con Git (sin descargar el zip)

```bash
# 1. Dependencias del sistema (Node 18+ requerido)
sudo pacman -Syu --needed git nodejs npm base-devel python

# 2. Clonar el repo correcto (rama anime-futurista)
git clone -b urukais-klick-anime-futurista https://github.com/urukaisk-maker/urukais-web-automation.git
cd urukais-web-automation

# 3. Dependencias del proyecto (sharp incluido)
npm install

# 4. Desplegar en local — elige una:
npm start                                          # serve en :3000
python3 -m http.server 3000 --bind 0.0.0.0         # sin descargar nada extra
```

Abre **http://localhost:3000**. Desde otros dispositivos de tu red: `http://<IP-de-tu-Garuda>:3000` (IP con `hostname -I`).

> 🔥 **Firewall:** si no accedes desde la red local: `sudo ufw allow 3000/tcp` · o · `sudo firewall-cmd --permanent --add-port=3000/tcp && sudo firewall-cmd --reload`

## C) Despliegue público en GitHub Pages 🌍

Este repo ya trae el pipeline en `.github/workflows/deploy.yml` (auditoría + publicación en cada push a `main`):

1. Fusiona la rama `urukais-klick-anime-futurista` a `main` (Pull Request).
2. En GitHub: **Settings → Pages → Source → GitHub Actions**.
3. Haz `git push` a `main` y sigue el despliegue en la pestaña **Actions** 🚀.

Alternativa rápida: **netlify.com → Drop**, arrastra la carpeta del proyecto y tendrás URL pública en segundos.

---

## 🧩 Probar los módulos por terminal (en Garuda)

```bash
node scripts/scaffold.js landing mi-proyecto
node scripts/audit.js mi-proyecto --out informe
node scripts/optimize-images.js assets/img dist/img
node scripts/component.js TarjetaProducto
node scripts/md-to-html.js contenido dist
node scripts/monitor.js sites/sites.json
node scripts/report.js informe.json informe-cliente.html
```

Alertas Slack del monitor: `SLACK_WEBHOOK_URL="https://hooks.slack.com/…" node scripts/monitor.js sites/sites.json`

## 🛠️ Solución de problemas

| Problema | Solución |
|---|---|
| `pacman` falla / claves GPG | `sudo pacman -Sy archlinux-keyring && sudo pacman -Syu` y reintenta |
| `sharp` no compila | Instala `base-devel python` (el script lo hace) y repite `npm install` |
| Puerto 3000 ocupado | `python3 -m http.server 5173 --bind 0.0.0.0` |
| No abre el navegador | Abre tú mismo http://localhost:3000 |
| Monitor «Sin acceso CORS» en la web | Normal en algunos sitios: usa `node scripts/monitor.js sites/sites.json` |

---

⚡ **Urukais KLick** · Manuel Casimiro Carrasco · Garuda Linux 🐧
