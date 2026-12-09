# Herdr Blue Sky

Uma janela escura e azul para quem roda vários agentes de código: à esquerda a navegação, os agentes e os spaces; no centro a conversa ou uma **Home** com um degradê pontilhado azul e uma caixa para começar um trabalho; à direita um painel que troca entre Files, Changes, Branch, Backlog e Worklog. Na primeira abertura um assistente de boas-vindas configura a máquina.

![Herdr Blue Sky](preview.png)

## What you see

Sem barra de título do sistema (`"titlebar": "none"`, botões do macOS em `[12, 16]`). Dois temas, escolhidos pelo modo do sistema: `blue-sky` (escuro: `canvas` `#050505`, `chrome` `#0a0a0a`) e `blue-sky-light` (claro: `canvas` `#eef2f8`, `chrome` `#f4f6fa`, texto `#111827`, mesmo `accent` `#266ff7`). Divisores de 1px na cor `border`, margem interna do terminal `[14, 12]`.

**Coluna esquerda, 331px** (fundo `chrome` `#0a0a0a`), de cima para baixo:
- Marca do Herdr, 46px (mod `workspace-chrome` de fábrica); arrastar move a janela.
- Navegação, 204px (`factory-sidebar`, `part: "nav"`): Home, Dashboard, New session, Agents, Histórico, e um cartão "Sem agente em foco" (o agente em foco quando há um).
- Lista de spaces (`spaces-sidebar`), ocupa o resto.
- Rodapé, 69px (`workspace-chrome`, `footer: true`): Settings e Add machine.

**Área de trabalho:**
- Barra de abas, 42px (`tabs-names`): as abas do space e, à direita, botões Files, Changes, Branch, Backlog, Worklog (cada um só aparece se estiver ligado).
- Corpo com 8px de margem e 8px entre as partes: a pilha principal (`main-stack`) e, à direita, o painel `panel` de 325px (mín. 280, máx. 900).
- Linha de status, 28px: `hide-names` à esquerda e, à direita, 104px de `worklog` com `part: "status"`.

**Pilha principal**, uma tela por vez, todas com raio 10 e borda de 1px na cor `border` (cada mod desenha a sua):
- `main`: os terminais da aba ativa (`{ "tab": "active" }`), cabeçalho de painel de 30px (`pane-names`), borda 1px `border`, foco 1px `#d97757`.
- `home`: o céu pontilhado, desenhado pelo próprio mod (`halftone-blue-soft.png` no escuro, `halftone-light.png` no claro), cortado como "cover" e preso no canto de baixo à direita; título grande "No que vamos trabalhar?", caixa de texto que cresce até 600px e depois rola, escolha de agente/conta, pasta e space, botão redondo azul de enviar; no canto superior direito o botão "Configurações".
- `history`: histórico de conversas.
- `dashboard`: um cartão por conta com os limites de 5 horas e da semana (a barra da semana tem uma linha de ritmo parelho e, abaixo, a previsão: "vai durar" ou quando acaba); a seção "Onde foi o uso" com o total de tokens, as barras por dia e as listas de projetos e modelos (7, 30 ou 90 dias); depois estatísticas, calendário e pull requests.
- `bluesky`: a tela de configurações (abaixo).

**Painel direito** (`panel-body`, ativo `worklog`): `files` (de fábrica), `changes` (`changes-plus`), `branch`, `esteira` (Backlog) e `worklog`.

**Tipografia e cor:** `accent` `#266ff7`, texto `#f2f2f2`, apagado `#a49d9a`, superfícies `#0e0e0e`/`#121212`/`#1a1a1a`. Rótulos de seção em caixa alta, 10.5px, `dim`. Botões em pílula (raio total), 28px de altura.

## How it behaves

**Status dos agentes** (cores do tema): `working` `#d8b64a`, ponto que pulsa (opacidade 0.35 a 1, período 1300ms); `blocked` `#e2695a`; `done` `#8fd18f`; `idle` `#8a8380`. `blocked` e `done` contam como "precisa de você": o item Agents mostra "N need attention" na cor `accent`; com agentes trabalhando mostra "Agents · N working".

**Cliques e teclas:**
- Home, Dashboard, Histórico e o botão "Configurações" da Home trocam a pilha principal (`layout.select`, `stack: "main-stack"`, `child`: `home`, `dashboard`, `history`, `bluesky`, `main`).
- `cmd-shift-o` abre a Home e `cmd-shift-j` volta ao terminal (seção `layout:blue-sky` de `keys.json`).
- Os botões da barra de abas escolhem o painel direito (`panel-body`).
- Na Home, Enter envia e Shift+Enter quebra a linha. A aba criada não recebe nome: ela segue o título que o agente dá à conversa.
- A tela **Configurações** (`blue-sky`): Verificação (Git, Python, `gh`, Claude Code, com comando para copiar), Geral (provedor, pasta dos projetos), Contas do Claude, Resumo do dia (escolha do modelo; o padrão é o mais leve do Claude ou do Antigravity), O que mostrar (liga/desliga Dashboard, Histórico, Changes, Branch, Backlog, Worklog, valem na hora) e Aparência (ocultar nomes). Barra fixa Salvar/Descartar quando há mudança; nada é gravado antes.
- **Assistente de boas-vindas** (`setup`, bloco flutuante): abre sozinho 1,5s depois de iniciar enquanto `shared("setup.done")` não for `true`. Boas-vindas com o degradê, depois Sua máquina, Projetos, Contas e O que ligar (com uma foto de cada ferramenta). Só grava em Concluir. Reabre por `setup.open`, pela paleta ("Configurar Herdr: assistente inicial") ou pelo botão Assistente inicial nas Configurações. Pedir de novo troca a janela, não empilha.

## Built from

Árvore do layout (`layouts/blue-sky.json`): `row root` → `column sidebar` (`brand`, `factory-nav`, `column sidebar-lists` com `spaces`, `sidebar-footer`) e `column work` (`tabs`, `row work-body` com `stack main-stack` e `column panel` com `stack panel-body`, `row status-row`). Flutuantes na borda de baixo, alinhados ao fim: `better-alerts` e `setup`. Raiz: `theme: { light: "blue-sky-light", dark: "blue-sky" }`, `toast: "toast-names"`, `preview: "layouts/blue-sky.svg"`.

**Mods deste pacote** (`mods/`, todos `place: "none"`): `factory-sidebar`, `factory-home`, `factory-history`, `factory-dashboard`, `factory-agents`, `factory-folders`, `blue-sky`, `setup`, `spaces-sidebar`, `tabs-names`, `pane-names`, `hide-names`, `changes-plus`, `branch`, `esteira`, `worklog`, `agent-control`, `better-alerts`, `toast-names`.

**De fábrica do Herdr, usados e não incluídos:** `files`, `workspace-chrome`.

**Estado compartilhado** (`shared`): `bluesky.features` (o que foi escondido), `names.hidden`, `setup.done`, `setup.projectsRoot`, `setup.github`, `factory.agent`. **Configuração:** `template.config.json` na pasta do Herdr (provedor, pasta dos projetos, contas, modelo do resumo). Cada mod que a lê tem um `config.js` com ela, e `mods/blue-sky/apply.py` regrava os dois.

**Funções e comandos do `herdr` usados:** `shared`/`setShared`, `openOverlay`/`closeOverlay`, `nextCommand`, `run` (`layout.select`, `pane.split`, `space.new`, `tab.new`), `pickFolder`, `notify`, `exec`, `readTextFile`, `appHome`, `theme`, `spaces()`, `tabs()`, `agents()`, `panes()`.

**Programas que rodam (`exec`):** `git`, `gh`, `glab`, `python3`, `hc`, `claude`, `agy`, `curl`, `sh`, `open`, `osascript`, `xdg-mime`, `gdbus`, `test`, `find`, `env`, `ddev`. Rede: `curl` na API do Bitbucket (só quando o provedor é Bitbucket) e o que `gh`/`glab` fazem. Leem fora da própria pasta: as pastas `~/.claude*` das contas do Claude Code, a pasta dos projetos escolhida e os dados do Worklog. Escrevem fora da própria pasta: `template.config.json` e os `config.js` dos outros mods (só quando você aperta Salvar ou Concluir, sempre com `.bak`).

**Arte:** `mods/factory-home/halftone-blue-soft.png` (escuro) e `halftone-light.png` (claro), 2400x1400, degradê pontilhado azul forte no canto inferior direito, ícones SVG dentro de cada mod e `layouts/blue-sky.svg` para o seletor de layouts. A imagem das boas-vindas é um recorte 1400x1080 do mesmo degradê, `mods/setup/img/ceu.png`.

## Watch out

- Copie também `themes/blue-sky.json` e `themes/blue-sky-light.json`: o layout aponta para eles e sem os arquivos as cores caem no padrão.
- Os mods de fábrica `files` e `workspace-chrome` precisam existir no Herdr (existem desde a 0.1.x). Não os sobrescreva.
- Um mod só importa da própria pasta. Por isso `provider.js`, `accounts.js`, `alias.js` e `models.js` aparecem repetidos em vários mods; deixe as cópias iguais.
- O perfil sem GitHub/GitLab/Bitbucket esconde Backlog e o cartão do PR; Python 3 é necessário para Dashboard, Histórico e Configurações.
- Faça `herdr-app check` em cada mod; o `check` não pega o que só aparece depois (listas, estados assíncronos), então abra as cinco telas.
- A caixa da Home só cresce se tiver `set_auto_grow` e `max_h(600)`; altura fixa impede o crescimento.
- Pedir ao agente um limite de tamanho de layout (`options`) não é usado aqui: o layout não tem opções, o que se liga e desliga fica na tela Configurações.
- Só macOS foi testado. Windows, Linux, GitLab e Bitbucket não.
- O nome "Blue Sky" lembra a rede social Bluesky; é só o nome deste layout.

## Done when

1. `herdr-app check mods/<nome>` passa para cada um dos 19 mods, e `layouts/blue-sky.json` não gera `layout.error`.
2. Com `appearance` `light` e depois `dark`, o layout usa `blue-sky-light` e `blue-sky`, e a Home troca de imagem. `layout.switch {name: "blue-sky"}` mostra a coluna esquerda de 331px, a barra de abas de 42px e a linha de status de 28px.
3. `layout.select` com `child` igual a `home`, `history`, `dashboard`, `bluesky` e `main` mostra cada tela da pilha.
4. Digitar vários parágrafos na Home faz a caixa crescer até 600px e depois rolar por dentro; Shift+Enter quebra a linha e Enter envia.
5. Com `setup.done` falso, o assistente abre sozinho; `setup.open` três vezes seguidas deixa uma janela só; Concluir grava `setup.done` e fecha.
6. Em Configurações, desligar Branch faz o botão Branch sumir da barra de abas na hora.
7. Salvar mudando a pasta dos projetos atualiza `template.config.json` (com `.bak`) e os `config.js`; um `template.config.json` quebrado não é sobrescrito.
8. No Dashboard, com conversas do Claude em `~/.claude/projects`, "Onde foi o uso" soma tokens por projeto e modelo e a comparação com o período anterior só aparece quando há histórico desde o começo dele.
9. Um agente em `working` mostra o ponto amarelo pulsando, e um em `blocked` ou `done` faz o Agents mostrar "N need attention".
