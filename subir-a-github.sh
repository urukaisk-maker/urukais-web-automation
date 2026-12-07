#!/usr/bin/env bash
# 🚀 Urukais KLick — sube los cambios buenos a TU repo urukais-web-automation
# Uso (desde la carpeta descomprimida del zip):
#   ./subir-a-github.sh ~/proyectos/urukais-klick
# Si no pasas ruta, usa ~/proyectos/urukais-klick por defecto.
set -euo pipefail

RAMA="urukais-klick-anime-futurista"
DESTINO="${1:-$HOME/proyectos/urukais-klick}"
FUENTE="$(cd "$(dirname "$0")" && pwd)"

echo "⚡ Urukais KLick → subir a GitHub"
echo "   Origen (archivos buenos): $FUENTE"
echo "   Destino (tu clon):        $DESTINO"
echo "──────────────────────────────────────────────"

if [ ! -d "$DESTINO/.git" ]; then
  echo "❌ No encuentro un repo git en $DESTINO"
  echo "   Clona primero el repo correcto:"
  echo "   git clone https://github.com/urukaisk-maker/urukais-web-automation.git $DESTINO"
  exit 1
fi

cd "$DESTINO"

# 1) Rama nueva (sin tocar main). Si ya existe, entra en ella.
if git show-ref --verify --quiet "refs/heads/$RAMA"; then
  echo "🌿 La rama $RAMA ya existe: entro en ella"
  git checkout "$RAMA"
else
  git checkout -b "$RAMA"
  echo "🌿 Rama creada: $RAMA (desde $(git branch --show-current))"
fi

# Muestra commits locales que aún no están en origin/main (por si hubiera alguno tuyo)
echo "📌 Commits en esta rama que aún no están en GitHub:"
git log --oneline origin/main..HEAD 2>/dev/null || git log --oneline -3

# 2) Copiar los archivos buenos (sin .git ni node_modules, vía tar)
echo "📂 Copiando archivos…"
tar -C "$FUENTE" --exclude=.git --exclude=node_modules -cf - . | tar -C "$DESTINO" -xf -

# 3) Commit (solo si hay cambios)
git config user.name  >/dev/null 2>&1 || git config user.name "urukaisk-maker"
git config user.email >/dev/null 2>&1 || git config user.email "urukaisk-maker@users.noreply.github.com"
# Añade solo los archivos del paquete + cambios en archivos ya versionados.
# Así, un archivo suelto creado por accidente en la carpeta no se cuela en el commit.
git add -u
(cd "$FUENTE" && find . -type f -not -path './node_modules/*' -not -path './.git/*' | sed 's|^\./||') | while IFS= read -r f; do git add -- "$f" 2>/dev/null || true; done
if git diff --cached --quiet; then
  echo "ℹ️  Nada nuevo que commitear (los archivos ya estaban)."
else
  git commit -m "⚡ Urukais KLick anime-futurista: web completa + módulos 5-8 + instalador Garuda"
  echo "✔ Commit creado"
fi

# 4) Subir la rama y abrir la PR (se salta con DRY_RUN=1)
if [ "${DRY_RUN:-0}" = "1" ]; then
  echo "🧪 DRY_RUN=1: no subo nada. Esto sería:"
  echo "   git push -u origin $RAMA"
  echo "   gh pr create --base main --head $RAMA --fill"
else
  echo "⬆️  Subiendo rama a GitHub…"
  git push -u origin "$RAMA"
  echo "🔀 Creando Pull Request hacia main…"
  gh pr create --base main --head "$RAMA" --fill \
    || echo "ℹ️  La PR ya existe o GitHub te la pedirá en la web: revisa la pestaña Pull requests."
fi

echo "──────────────────────────────────────────────"
echo "🎉 Hecho. Siguiente paso en tu Garuda:"
echo "   cd $DESTINO && chmod +x instalar-garuda.sh && ./instalar-garuda.sh"
echo "   → se abre http://localhost:3000 ⚡"
