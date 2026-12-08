#!/bin/sh
# Confere o repositório antes de publicar ou de abrir um PR:
#   - todo mod passa no `herdr-app check`
#   - os arquivos compartilhados estão iguais (provider.js, accounts.js, alias.js)
#   - todo mod que importa ./config.js tem o arquivo, e todo mod está em docs/MODS.md
#   - o teste do grafo da Branch passa
#   - VERSION, mods/blue-sky/version.js e CHANGELOG.md falam da mesma versão
#   - não sobrou nome de pessoa, conta ou cliente no código
set -e
cd "$(dirname "$0")/.."
erro=0
falha() { echo "FALHA: $*"; erro=1; }

for m in mods/*/; do
  m="${m%/}"; n="${m#mods/}"
  out=$(herdr-app check "$m" 2>&1 | grep -E "check (passed|failed)" || true)
  case "$out" in *passed*) ;; *) falha "herdr-app check $n";; esac
  grep -q "\`$n\`" docs/MODS.md || falha "$n não está em docs/MODS.md"
  for f in $(grep -l 'from "./config.js"' "$m"/*.js 2>/dev/null); do [ -f "$m/config.js" ] || falha "$n importa config.js e não tem o arquivo"; done
done

for m in factory-agents factory-dashboard factory-history factory-home factory-sidebar; do
  cmp -s mods/spaces-sidebar/accounts.js mods/$m/accounts.js || falha "accounts.js diferente em $m (rode scripts/sync-shared.sh)"; done
cmp -s mods/esteira/provider.js mods/branch/provider.js || falha "provider.js diferente em branch (rode scripts/sync-shared.sh)"
for f in mods/*/alias.js; do cmp -s mods/hide-names/alias.js "$f" || falha "alias.js diferente em $f"; done

cmp -s mods/worklog/models.js mods/blue-sky/models.js || falha "models.js diferente em blue-sky (rode scripts/sync-shared.sh)"
V="$(cat VERSION)"
grep -qF "\"$V\"" mods/blue-sky/version.js || falha "mods/blue-sky/version.js não está na versão $V"
grep -qF "## [$V]" CHANGELOG.md || falha "CHANGELOG.md não tem a versão $V"

node mods/branch/graph.test.mjs >/dev/null || falha "teste do grafo"

if grep -rIniE "claude-(rmd|skillzy)|gmail\.com|/Users/[a-z]+/" --exclude-dir=.git --exclude='*.d.ts' --exclude=verificar.sh mods layouts themes *.json 2>/dev/null | grep -v "C:/Users/x"; then falha "dado pessoal no código"; fi

[ $erro = 0 ] && echo "tudo certo" || exit 1
