# ⚡ Urukais KLick

Herramientas de automatización para el desarrollo web profesional: desde crear un proyecto hasta revisarlo, optimizarlo, desplegarlo, vigilarlo e informar a clientes, con menos trabajo repetitivo.

> Proyecto creado por **Manuel Casimiro Carrasco** ([@urukaisk-maker](https://github.com/urukaisk-maker)).

## Requisitos

- Node.js 18 o superior.
- npm (incluido con Node.js).
- Git y, opcionalmente, GitHub CLI (`gh`).

## Instalación

```bash
git clone https://github.com/urukaisk-maker/urukais-web-automation.git
cd urukais-web-automation
npm install
```

`npm install` es obligatorio para el optimizador de imágenes, que usa `sharp`.

## Módulos

| # | Módulo | Comando | Archivo | Estado |
|---|--------|---------|---------|--------|
| 1 | Generador de proyectos | `node scripts/scaffold.js <landing\|portafolio\|tienda\|blog> <nombre>` | `scripts/scaffold.js` | Probado |
| 2 | Auditor de calidad | `node scripts/audit.js <carpeta> --out informe` | `scripts/audit.js` | Probado |
| 3 | Optimizador de imágenes | `node scripts/optimize-images.js <entrada> <salida>` | `scripts/optimize-images.js` | Probado |
| 4 | Pipeline de despliegue | GitHub Actions en cada PR y push a `main` | `.github/workflows/deploy.yml` | Listo para configurar |
| 5 | Generador de componentes | `node scripts/component.js <NombrePascal>` | `scripts/component.js` | Probado |
| 6 | Gestor de contenido | `node scripts/md-to-html.js <carpeta-md> <salida>` | `scripts/md-to-html.js` | Probado |
| 7 | Monitor de sitios | `node scripts/monitor.js sites/sites.json` | `scripts/monitor.js` | Probado |
| 8 | Informes para clientes | `node scripts/report.js informe.json informe-cliente.html` | `scripts/report.js` | Probado |

## 📡 Investigación 2026 aplicada

Tras investigar el estado del rendimiento web en 2026, los módulos se alinean con las **Core Web Vitals** (LCP ≤ 2,5s · INP ≤ 200ms · CLS ≤ 0,1):

- **Auditor v2026:** categorías accesibilidad/rendimiento/seo/buenas-prácticas con checks de CLS (width/height), formatos AVIF/WebP, lazy bajo el fold (nunca en el hero), scripts bloqueantes, canonical/Open Graph, `rel="noopener"` e IDs duplicados.
- **Optimizador:** AVIF principal + WebP de respaldo en 480/800/1200px, con `optimization-report.json` de pesos por variante.
- **Scaffold:** genera también `.github/workflows/deploy.yml` (con `concurrency: cancel-in-progress: false`), `404.html` y `manifest.webmanifest`, más checklist CWV en su README.
- **Pipeline web:** selector de versión de Node, pasos opcionales de auditoría/optimización y monitor 24/7 con cron horario.
- **Monitor:** historial persistente (`monitor-history.json`) y cálculo de **uptime** por sitio.
- **Informes:** recomendaciones automáticas según los hallazgos (CLS/LCP/INP, accesibilidad, SEO).

## 🌐 Modo web (anime-futurista)

La portada `index.html` es una app web con los 8 módulos funcionando en el navegador (sin subir datos a ningún servidor):

```bash
npm start          # http://localhost:3000
# o, sin descargar nada:
python3 -m http.server 3000 --bind 0.0.0.0
```

Guía completa paso a paso: [`INSTRUCCIONES.md`](INSTRUCCIONES.md) · 🐧 Garuda Linux: [`DESPLIEGUE-GARUDA.md`](DESPLIEGUE-GARUDA.md)

## Uso rápido

Crear un proyecto nuevo:

```bash
node scripts/scaffold.js landing mi-proyecto
```

Auditar un sitio:

```bash
node scripts/audit.js mi-proyecto --out informe
```

Optimizar imágenes (coloca las originales en `assets/img/`):

```bash
node scripts/optimize-images.js assets/img dist/img
```

Crear un componente:

```bash
node scripts/component.js TarjetaProducto
```

Convertir Markdown a HTML e informar a un cliente:

```bash
node scripts/md-to-html.js contenido dist
node scripts/report.js informe.json informe-cliente.html
```

## ⚙️ Configuración (.env) y opciones útiles

Copia `.env.example` a `.env` y rellena `SLACK_WEBHOOK_URL`, `WEBHOOK_URL` (webhook genérico) o `MONITOR_EMAIL`. Los scripts cargan `.env` solos; la terminal tiene prioridad.

```bash
node scripts/scaffold.js landing mi-proyecto --dry-run   # ver qué se crearía
node scripts/scaffold.js landing mi-proyecto --docker --git
node scripts/component.js MiModal modal --dry-run
node scripts/audit.js mi-proyecto --out informe --fail-under=80 --lighthouse
node scripts/optimize-images.js assets/img dist/img --quality=80 --widths=480,800,1200 --formats=avif,webp
node scripts/monitor.js sites/sites.json --watch=60      # continuo (sin --watch: puntual)
node scripts/report.js informe.json informe-cliente.html monitor-history.json
```

## Limitaciones conocidas

- **Auditor:** las comprobaciones son heurísticas y básicas. No sustituyen a Lighthouse ni a una auditoría completa de accesibilidad.
- **Optimizador:** requiere `npm install` antes de ejecutarse.
- **Monitor:** las alertas por Slack requieren la variable `SLACK_WEBHOOK_URL`. Las alertas por correo están pendientes.
- **Pipeline:** la publicación en GitHub Pages requiere activar *Settings → Pages → Source → GitHub Actions*.

