#!/bin/sh
# Instala o Herdr Blue Sky (macOS ou Linux). Veja docs/INSTALAR.md.
#
#   ./install.sh                         # pergunta o perfil
#   ./install.sh --perfil essencial      # sem GitHub/GitLab e sem Python
#   ./install.sh --perfil completo       # tudo
#   ./install.sh --config meu.json       # usa o seu template.config.json
#   ./install.sh --overlay ../minha-camada   # sua camada por cima (config, ícones, atalhos)
#   ./install.sh branch setup            # só estes mods (nomes das pastas em mods/)
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
# Mods que precisam de CLI do provedor (gh/glab) ou de Python: ficam de fora do perfil essencial.
SO_COMPLETO="blue-sky esteira agent-control factory-dashboard factory-history factory-home factory-sidebar hide-names worklog"

PERFIL=""; CONFIG=""; OVERLAY=""; LISTA=""
while [ $# -gt 0 ]; do
  case "$1" in
    --perfil) PERFIL="$2"; shift 2;;
    --config) CONFIG="$2"; shift 2;;
    --overlay) OVERLAY="$2"; shift 2;;
    -h|--help) sed -n 2,11p "$0"; exit 0;;
    *) LISTA="$LISTA $1"; shift;;
  esac
done
if [ -n "$OVERLAY" ]; then OVERLAY="$(cd "$OVERLAY" && pwd)"; [ -z "$CONFIG" ] && [ -f "$OVERLAY/template.config.json" ] && CONFIG="$OVERLAY/template.config.json"; fi

if [ -z "$PERFIL" ] && [ -z "$LISTA" ]; then
  echo "Qual perfil?"
  echo "  1) essencial - painéis, Changes e popup de configuração. Sem Python nem CLI de provedor."
  echo "  2) completo  - tudo: Backlog, Worklog, Dashboard, contas do Claude. Precisa de Python 3 e gh/glab."
  printf "Escolha [1]: "; read -r r
  [ "$r" = "2" ] && PERFIL=completo || PERFIL=essencial
fi

MODS=""
if [ -n "$LISTA" ]; then
  for m in $LISTA; do [ -d "$AQUI/mods/$m" ] || { echo "Mod desconhecido: $m"; exit 1; }; MODS="$MODS $m"; done
else
  case "$PERFIL" in essencial|completo) ;; *) echo "Perfil inválido: $PERFIL (essencial ou completo)"; exit 1;; esac
  for d in "$AQUI"/mods/*/; do
    m="$(basename "$d")"
    [ "$PERFIL" = essencial ] && case " $SO_COMPLETO " in *" $m "*) continue;; esac
    MODS="$MODS $m"
  done
fi

mkdir -p "$DEST/mods" "$DEST/layouts" "$DEST/themes"
BAK="$DEST/backups/$(date +%Y%m%d-%H%M%S)"
guardar() { [ -e "$1" ] || return 0; mkdir -p "$BAK/$2"; mv "$1" "$BAK/$2/"; }

# 1) configuração: a sua, a existente ou o exemplo
if [ -n "$CONFIG" ]; then cp "$CONFIG" "$DEST/template.config.json"
elif [ ! -f "$DEST/template.config.json" ]; then cp "$AQUI/template.config.example.json" "$DEST/template.config.json"; fi

# 2) mods (o que já existia vai para backups/)
for m in $MODS; do
  guardar "$DEST/mods/$m" mods
  mkdir -p "$DEST/mods/$m"; cp -R "$AQUI/mods/$m/." "$DEST/mods/$m/"
  # a configuração entra em cada mod que a importa (um mod só importa da própria pasta)
  [ -f "$DEST/mods/$m/config.js" ] && { printf 'export default '; cat "$DEST/template.config.json"; printf ';\n'; } > "$DEST/mods/$m/config.js"
done
for d in layouts themes icons; do
  [ -d "$AQUI/$d" ] || continue
  mkdir -p "$DEST/$d"; cp -R "$AQUI/$d/." "$DEST/$d/"
done

# 3) sua camada por cima (opcional): ícones, atalhos, temas, layouts, notas para os agentes
if [ -n "$OVERLAY" ]; then
  for d in space-icons themes layouts icons; do [ -d "$OVERLAY/$d" ] && { mkdir -p "$DEST/$d"; cp -R "$OVERLAY/$d/." "$DEST/$d/"; }; done
  for f in keys.json settings.json AGENTS.local.md esteira-guia.md; do [ -f "$OVERLAY/$f" ] && cp "$OVERLAY/$f" "$DEST/$f"; done
fi
[ -f "$DEST/keys.json" ] || cp "$AQUI/keys.json" "$DEST/keys.json"
[ -e "$DEST/esteira-guia.md" ] || cp "$AQUI/esteira-guia.md" "$DEST/esteira-guia.md"

echo "Instalado em $DEST: $(echo $MODS | wc -w | tr -d ' ') mods."
[ -d "$BAK" ] && echo "O que havia antes ficou em $BAK"
case "$PERFIL" in completo) for c in git python3; do command -v "$c" >/dev/null || echo "Aviso: não achei '$c'."; done
  P="$(sed -n 's/.*"provider": *"\([a-z]*\)".*/\1/p' "$DEST/template.config.json" | head -1)"
  case "$P" in gitlab) command -v glab >/dev/null || echo "Aviso: não achei 'glab' (GitLab).";; none|bitbucket) ;; *) command -v gh >/dev/null || echo "Aviso: não achei 'gh' (GitHub).";; esac;; esac
echo "Abra o Herdr e escolha o layout: blue-sky (perfil completo) ou main (essencial). Para mudar a configuração: edite $DEST/template.config.json e rode este instalador de novo."
