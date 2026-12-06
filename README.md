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
| 4 | Pipeline de despliegue | GitHub Actions en cada PR y push a `main` | `.github/workflows/deploy.yml` | Pendiente de validar en GitHub |
| 5 | Generador de componentes | `node scripts/component.js <NombrePascal>` | `scripts/component.js` | Probado |
| 6 | Gestor de contenido | `node scripts/md-to-html.js <carpeta-md> <salida>` | `scripts/md-to-html.js` | Pendiente |
| 7 | Monitor de sitios | `node scripts/monitor.js sites/sites.json` | `scripts/monitor.js` | Pendiente |
| 8 | Informes para clientes | `node scripts/report.js informe.json informe-cliente.html` | `scripts/report.js` | Pendiente |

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

## Limitaciones conocidas

- **Auditor:** las comprobaciones son heurísticas y básicas. No sustituyen a Lighthouse ni a una auditoría completa de accesibilidad.
- **Optimizador:** requiere `npm install` antes de ejecutarse.
- **Monitor:** las alertas por Slack requieren la variable `SLACK_WEBHOOK_URL`. Las alertas por correo están pendientes.
- **Pipeline:** la publicación en GitHub Pages requiere activar *Settings → Pages → Source → GitHub Actions*.

