#!/usr/bin/env bash
# Abre a Calculadora de Pontos como app: sobe o servidor local (Python) e abre
# uma janela standalone (modo app). Ao FECHAR a janela, o servidor para sozinho.
#
# Uso:
#   ./abrir-app.sh               abre o app
#   ./abrir-app.sh --instalar    põe no menu de aplicativos (dá pra fixar na dock),
#                                abre sozinho ao entrar na sessão e todo dia útil às 07:30
#   ./abrir-app.sh --desinstalar desfaz o --instalar
#   ./abrir-app.sh --auto        abre só se ainda não estiver aberto (usado pelo autostart/timer)

cd "$(dirname "$0")" || exit 1
SELF="$(pwd)/$(basename "$0")"
PORT=8000
PROFILE="$HOME/.local/share/pontos-app"   # perfil dedicado (guarda os dados do app)
NOME=CalculadoraPontos
APPS="$HOME/.local/share/applications"
AUTOSTART="$HOME/.config/autostart"
UNITS="$HOME/.config/systemd/user"
HORARIO="Mon..Fri 07:30"                  # quando o timer reabre o app (dias úteis)

app_aberto() { pgrep -f -- "--user-data-dir=$PROFILE" >/dev/null 2>&1; }

case "$1" in
  --instalar)
    mkdir -p "$APPS" "$AUTOSTART" "$UNITS" "$PROFILE"
    # ícone: o do código-fonte, se existir ao lado (repo); senão um genérico do sistema
    ICON=accessories-calculator
    for I in "../src/icon.svg" "icon.svg"; do
      [ -f "$I" ] && { cp "$I" "$PROFILE/icone.svg"; ICON="$PROFILE/icone.svg"; break; }
    done
    entrada() {  # $1 = destino, $2 = argumentos extras
      cat > "$1" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=Calculadora de Pontos
Comment=Calculadora de horas, banco de horas e espelho de ponto
Exec="$SELF" $2
Icon=$ICON
Terminal=false
Categories=Utility;
StartupWMClass=$NOME
EOF
    }
    entrada "$APPS/$NOME.desktop" ""
    entrada "$AUTOSTART/$NOME.desktop" "--auto"
    echo "X-GNOME-Autostart-Delay=15" >> "$AUTOSTART/$NOME.desktop"
    cat > "$UNITS/calculadora-pontos.service" <<EOF
[Unit]
Description=Calculadora de Pontos (abre o app se estiver fechado)

[Service]
Type=simple
ExecStart="$SELF" --auto
EOF
    cat > "$UNITS/calculadora-pontos.timer" <<EOF
[Unit]
Description=Abre a Calculadora de Pontos todo dia útil

[Timer]
OnCalendar=$HORARIO

[Install]
WantedBy=timers.target
EOF
    systemctl --user daemon-reload && systemctl --user enable --now calculadora-pontos.timer >/dev/null 2>&1
    command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS" >/dev/null 2>&1
    echo "Instalado:"
    echo "  - menu de aplicativos: \"Calculadora de Pontos\" (abra e clique com o direito > Fixar no painel)"
    echo "  - abre sozinho ao entrar na sessão"
    echo "  - abre sozinho em: $HORARIO (se estiver fechado)"
    exit 0 ;;
  --desinstalar)
    systemctl --user disable --now calculadora-pontos.timer >/dev/null 2>&1
    rm -f "$APPS/$NOME.desktop" "$AUTOSTART/$NOME.desktop" "$UNITS"/calculadora-pontos.{service,timer}
    systemctl --user daemon-reload
    echo "Removido (os dados do app em $PROFILE continuam)."
    exit 0 ;;
  --auto)
    app_aberto && exit 0 ;;
esac

# --- localizar Python 3 ---
if command -v python3 >/dev/null 2>&1; then PY=python3
elif command -v python >/dev/null 2>&1; then PY=python
else
  command -v zenity >/dev/null 2>&1 && zenity --error --text="Python 3 nao encontrado.\nInstale com: sudo apt install python3"
  echo "[ERRO] Python 3 nao encontrado."; exit 1
fi

# PORTA FIXA (8000): origem estável = o login do site de ponto no iframe persiste.
# Se a porta já estiver ocupada, o app provavelmente já está rodando — só reabrimos.
URL="http://localhost:${PORT}/calculadora-pontos.html"
SRV=""
if command -v ss >/dev/null 2>&1 && ss -ltn 2>/dev/null | grep -q ":${PORT} "; then
  echo "Servidor já ativo na porta ${PORT} — reabrindo o app."
else
  "$PY" -m http.server "$PORT" >/dev/null 2>&1 &
  SRV=$!
  trap 'kill $SRV 2>/dev/null' EXIT INT TERM
  sleep 1
fi

# --- modo leve: a janela do app não precisa de extensões, sync, tradução, compras, carteira,
#     barra lateral etc. Medido no Edge: ~30% menos memória e 5 processos a menos.
LEVE=(--no-first-run --no-default-browser-check --disable-extensions --disable-default-apps
  --disable-component-extensions-with-background-pages --disable-background-networking
  --disable-component-update --disable-sync --renderer-process-limit=1 --process-per-site
  --disable-features=msEdgeShopping,msShoppingTrigger,msWalletHubEntry,EdgeWallet,msEntityExtraction,msEdgeSidebarV2,msHubApps,msEdgeTranslate,Translate,msUndersideButton,msCopilot,msImplicitSignin,AutofillServerCommunication,OptimizationHints,MediaRouter,SpareRendererForSitePerProcess)

# --- abrir em modo app numa instancia dedicada (bloqueia ate a janela fechar) ---
for B in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge microsoft-edge-stable brave-browser; do
  if command -v "$B" >/dev/null 2>&1; then
    "$B" --app="$URL" --user-data-dir="$PROFILE" --class=$NOME --name=$NOME "${LEVE[@]}" >/dev/null 2>&1
    exit 0   # janela fechada -> o trap mata o servidor
  fi
done

# --- sem navegador Chromium: usa o padrao (servidor fica ate Ctrl+C) ---
command -v xdg-open >/dev/null 2>&1 && xdg-open "$URL" >/dev/null 2>&1
[ -n "$SRV" ] && { echo "App em $URL — pressione Ctrl+C para parar o servidor."; wait "$SRV"; }
