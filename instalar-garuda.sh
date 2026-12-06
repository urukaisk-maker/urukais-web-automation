#!/usr/bin/env bash
# ⚡ Urukais KLick — Instalador para Garuda Linux (Arch)
# Repo correcto: https://github.com/urukaisk-maker/urukais-web-automation
# Uso:  ./instalar-garuda.sh              → instala y abre la web
#       ./instalar-garuda.sh --servicio   → además crea un servicio systemd (arranque automático)
#       ./instalar-garuda.sh --no-abrir   → instala sin abrir el navegador
set -u

PUERTO=3000
SERVICIO=0
ABRIR=1
for arg in "$@"; do
  case "$arg" in
    --servicio) SERVICIO=1 ;;
    --no-abrir) ABRIR=0 ;;
  esac
done

echo "⚡ Urukais KLick — instalador para Garuda Linux"
echo "──────────────────────────────────────────────"

# 1) Comprobar que es Garuda/Arch
if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  case "${ID:-} ${ID_LIKE:-}" in
    *garuda*|*arch*) echo "✅ Sistema detectado: ${PRETTY_NAME:-Arch/Garuda}" ;;
    *) echo "⚠️  No parece Garuda/Arch (${PRETTY_NAME:-desconocido}). El script usa pacman; si tu distro no lo tiene, usa la instalación manual de DESPLIEGUE-GARUDA.md." ;;
  esac
fi

# 2) Instalar dependencias con pacman (Garuda/Arch)
if command -v pacman >/dev/null 2>&1; then
  echo "📦 Instalando git, Node.js, npm y herramientas de compilación (para sharp)…"
  sudo pacman -Sy --needed --noconfirm git nodejs npm base-devel python || {
    echo "❌ Falló pacman. Prueba primero: sudo pacman -Syu  y vuelve a ejecutar."
    exit 1
  }
else
  echo "⚠️  Sin pacman: se asume que git/node/npm ya están instalados."
fi

# 3) Dependencias del proyecto (sharp para el optimizador por terminal)
echo "📦 Instalando dependencias de Urukais KLick (npm install)…"
npm install || {
  echo "❌ npm install falló. Revisa tu conexión e inténtalo de nuevo."
  exit 1
}

# 4) Acceso directo en el menú de aplicaciones
APPS_DIR="$HOME/.local/share/applications"
mkdir -p "$APPS_DIR"
cat > "$APPS_DIR/urukais-klick.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=⚡ Urukais KLick
Comment=Automatización web anime-futurista
Exec=bash -c 'cd "$PWD" && (python3 -m http.server $PUERTO --bind 0.0.0.0 >/tmp/urukais-klick.log 2>&1 &) ; sleep 1; xdg-open http://localhost:$PUERTO'
Icon=utilities-terminal
Terminal=false
Categories=Development;Network;
EOF
echo "🖥️  Acceso directo creado en el menú de aplicaciones"

# 5) Servicio systemd de usuario (opcional, con --servicio)
if [ "$SERVICIO" = "1" ]; then
  mkdir -p "$HOME/.config/systemd/user"
  cat > "$HOME/.config/systemd/user/urukais-klick.service" <<EOF
[Unit]
Description=⚡ Urukais KLick (web local)
After=network.target

[Service]
Type=simple
WorkingDirectory=$PWD
ExecStart=/usr/bin/python3 -m http.server $PUERTO --bind 0.0.0.0
Restart=on-failure

[Install]
WantedBy=default.target
EOF
  systemctl --user daemon-reload
  systemctl --user enable --now urukais-klick.service
  echo "🚀 Servicio activado: systemctl --user status urukais-klick"
fi

# 6) Arrancar la web (si no se instaló como servicio)
IP_LOCAL="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ "$SERVICIO" != "1" ]; then
  echo "🌐 Arrancando en http://localhost:$PUERTO … (Ctrl+C para parar)"
  ( sleep 2; [ "$ABRIR" = "1" ] && xdg-open "http://localhost:$PUERTO" >/dev/null 2>&1 || true ) &
  python3 -m http.server "$PUERTO" --bind 0.0.0.0
else
  [ "$ABRIR" = "1" ] && xdg-open "http://localhost:$PUERTO" >/dev/null 2>&1 || true
  echo "✅ Desplegado como servicio."
fi

echo "──────────────────────────────────────────────"
echo "🎉 Urukais KLick listo:"
echo "   Local:  http://localhost:$PUERTO"
[ -n "$IP_LOCAL" ] && echo "   Red local (Garuda): http://$IP_LOCAL:$PUERTO"
echo "   Para pararlo: Ctrl+C  ·  Como servicio: systemctl --user stop urukais-klick"
