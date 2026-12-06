#!/bin/sh
# Instala os mods deste repositório no Herdr (macOS ou Linux).
#   ./install.sh                  # instala todos
#   ./install.sh branch setup     # só os que você escolher
# Mods: herdr-dashboard  branch  setup  esteira
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
TODOS="herdr-dashboard branch setup esteira"
ESCOLHA="${*:-$TODOS}"

for m in $ESCOLHA; do
  [ -d "$AQUI/mods/$m" ] || { echo "Mod desconhecido: $m (use: $TODOS)"; exit 1; }
done
mkdir -p "$DEST/mods" "$DEST/layouts"
for m in $ESCOLHA; do
  if [ -d "$DEST/mods/$m" ]; then
    mv "$DEST/mods/$m" "$DEST/mods/$m.bak-$(date +%Y%m%d-%H%M%S)"
  fi
  cp -R "$AQUI/mods/$m" "$DEST/mods/$m"
  echo "instalado: $m"
done
[ -e "$DEST/layouts/branch.json" ] || cp "$AQUI/layouts/branch.json" "$DEST/layouts/branch.json"

case " $ESCOLHA " in *" esteira "*|*" herdr-dashboard "*|*" branch "*)
  command -v gh >/dev/null || echo "Aviso: sem 'gh' o cartão do PR, a Esteira e o Dashboard ficam de fora (o grafo da Branch funciona sem)." ;;
esac
case " $ESCOLHA " in *" herdr-dashboard "*) command -v python3 >/dev/null || echo "Aviso: o Dashboard precisa de python3." ;; esac
echo; echo "Pronto em $DEST. Abra o Herdr e escolha o layout 'branch' (aba Branch, Esteira e popup de configuração)."
