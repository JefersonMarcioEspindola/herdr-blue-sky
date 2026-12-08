#!/bin/sh
# Um mod só importa da própria pasta, então alguns arquivos existem em várias cópias iguais.
# Edite a cópia "oficial" e rode este script para espalhar:
#   provider.js  (oficial: mods/esteira)         -> mods/branch
#   accounts.js  (oficial: mods/spaces-sidebar)  -> factory-agents, factory-dashboard, factory-history, factory-home, factory-sidebar
#   alias.js     (oficial: mods/hide-names)      -> todos os outros mods que têm um
#   models.js    (oficial: mods/worklog)         -> blue-sky
set -e
R="$(cd "$(dirname "$0")/.." && pwd)/mods"
cp "$R/esteira/provider.js" "$R/branch/provider.js"
for m in factory-agents factory-dashboard factory-history factory-home factory-sidebar; do cp "$R/spaces-sidebar/accounts.js" "$R/$m/accounts.js"; done
for f in "$R"/*/alias.js; do [ "$f" = "$R/hide-names/alias.js" ] || cp "$R/hide-names/alias.js" "$f"; done
cp "$R/worklog/models.js" "$R/blue-sky/models.js"
echo "cópias sincronizadas"
