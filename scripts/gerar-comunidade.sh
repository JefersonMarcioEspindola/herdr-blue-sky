#!/bin/sh
# Monta blue-sky/ no formato que o herdr.dev lê (layouts/, mods/, themes/, RECIPE.md, preview.png).
# Só entram os mods que são nossos: os que o Herdr já traz de fábrica ficam de fora, senão o
# agente de quem instalar teria de renomeá-los. Rode depois de mudar um mod ou o layout.
set -e
cd "$(dirname "$0")/.."
DEST=blue-sky
FABRICA="agents confirm files help machine-add menu new-menu pane peek picker prompt spaces tabs terminals-bar terminals-pane toast win98 workspace-chrome workspace-status worktree changes sheet-pane sheet-side sheet-tabs"
# RECIPE.md e preview.png são escritos à mão e ficam
mkdir -p "$DEST"; rm -rf "$DEST/layouts" "$DEST/mods" "$DEST/themes" "$DEST/keys.json"
mkdir -p "$DEST/layouts" "$DEST/mods" "$DEST/themes"
cp layouts/blue-sky.json layouts/blue-sky.svg "$DEST/layouts/"
cp themes/blue-sky.json themes/blue-sky-light.json "$DEST/themes/"
cp keys.json "$DEST/keys.json"
for m in mods/*/; do
  n=$(basename "$m")
  case " $FABRICA " in *" $n "*) continue ;; esac
  mkdir -p "$DEST/mods/$n"; cp -R "$m". "$DEST/mods/$n/"
  rm -rf "$DEST/mods/$n/__pycache__" "$DEST/mods/$n/gpui-kit.d.ts" "$DEST/mods/$n/jsconfig.json"
done
cp docs/preview-loja.png "$DEST/preview.png"
echo "blue-sky/: $(ls "$DEST/mods" | wc -l) mods"
