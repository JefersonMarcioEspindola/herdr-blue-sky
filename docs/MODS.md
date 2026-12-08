# Mods

Cada pasta em `mods/` é um mod do Herdr. A coluna **Precisa de** diz o que o mod exige além do Herdr; `essencial` marca os que o perfil `essencial` instala.

## Painel lateral

| Mod | O que faz | Precisa de | Perfil |
| --- | --- | --- | --- |
| `branch` | Aba **Branch**: grafo de commits desenhado (lanes coloridas, merges), cartão do PR/MR da branch. Clicar num commit abre o diff dele no painel Changes | `git`; o cartão pede a CLI do provedor | essencial |
| `esteira` | Aba **Backlog**: issues e PRs do repositório (agora, em revisão, fila, entregue com GIF) | CLI do provedor | completo |
| `files` | Navegador de arquivos da pasta em foco, com prévia | | essencial |
| `changes-plus` | Arquivos alterados e diff, em três modos: **Agora** (o que falta commitar), **Branch** (tudo o que a branch mudou desde a main, master ou develop) e **Último commit**. Arquivos por pasta, filtro, marca de "visto" e copiar caminho. Setas ↑ ↓ ou ‹ › passam de um arquivo ao outro. Clicar num commit do grafo da aba Branch abre o diff dele aqui (um quarto modo, "Commit abc1234") | `git` | essencial |
| `worklog` | Aba **Worklog**: o que os agentes fizeram, dia a dia, com resumo do dia pelo Claude Code ou pelo Antigravity. Veja o [README](../mods/worklog/README.md) | Python 3; `claude` ou `agy` para o resumo | completo |
| `agent-control` | Painel do agente: troca modelo e effort, mostra limites e uso da sessão (Claude Code) | Python 3 | completo |

## Layouts e telas

| Mod | O que faz | Precisa de | Perfil |
| --- | --- | --- | --- |
| `workspace-chrome` | Moldura do layout: barra lateral, ícones e botões da janela | | essencial |
| `workspace-status` | Linha de status de baixo (host, branch, agentes) | | essencial |
| `spaces`, `spaces-sidebar` | Lista de Spaces em árvore, com foto do projeto, agentes e o **+** para abrir um agente; `spaces-sidebar` acrescenta a conta do Claude de cada agente | `spaces-sidebar`: Python 3 | `spaces` essencial |
| `agents` | Lista de agentes agrupada por estado | | essencial |
| `tabs`, `tabs-names` | Abas, com status do agente; `tabs-names` aceita apelidos (modo "esconder nomes") | | essencial |
| `pane`, `pane-names` | Cabeçalho do painel, com o chip do agente (modelo, % usado, janela de 5 horas) | | essencial |
| `terminals-bar`, `terminals-pane` | Barra superior e cabeçalho do layout `terminals` | | essencial |
| `peek` | Barra do agente espiado | | essencial |
| `picker` | "Ir para uma aba" | | essencial |

## Layout `blue-sky` (o completo)

| Mod | O que faz | Precisa de | Perfil |
| --- | --- | --- | --- |
| `blue-sky` | Tela de **Configurações**, aberta pelo canto da Home | Python 3 | completo |
| `factory-home` | Tela inicial: pergunta o que fazer e abre a sessão | Python 3 | completo |
| `factory-agents` | Escolha do agente da próxima sessão | | essencial |
| `factory-folders` | Pastas dos projetos, para escolher onde abrir a sessão | | essencial |
| `factory-sidebar` | Barra lateral com a conta do Claude de cada terminal | Python 3 | completo |
| `factory-history` | Histórico: conversas do Claude Code de todas as contas; um clique retoma | Python 3 | completo |
| `factory-dashboard` | Uso das contas do Claude (limite de 5 horas e semanal) e visão do GitHub: contribuições, PRs, repositórios. Veja [DASHBOARD](DASHBOARD.md) | Python 3, `claude` e `gh`, `glab` ou app password do Bitbucket | completo |
| `win98` | O layout "Herdr 98", todo em um mod | | essencial |

## Utilitários e diálogos

| Mod | O que faz | Precisa de | Perfil |
| --- | --- | --- | --- |
| `setup` | Assistente de boas-vindas: confere a máquina, projetos, contas e o que ligar (no essencial, só os dois primeiros). Reabre por "Configurar Herdr" na paleta | | essencial |
| `better-alerts` | Notificação do sistema quando um agente precisa de você ou termina | | essencial |
| `toast`, `toast-names` | Aparência das notificações; `toast-names` mostra foto do projeto e ícone da IA | | essencial |
| `hide-names` | Esconde nomes reais (spaces, pastas, branches, contas) para gravar a tela | Python 3 | completo |
| `worktree` | Criar, abrir e remover worktrees | `git` | essencial |
| `menu`, `new-menu` | Menus de contexto e de "novo agente" | | essencial |
| `confirm`, `prompt`, `help` | Confirmar uma ação, pedir um texto, lista de atalhos | | essencial |
| `machine-add` | Adicionar uma máquina remota (hosts do `~/.ssh/config`) | | essencial |

## Mods que vêm com o Herdr

O Herdr traz mods próprios (por exemplo os `sheet-*` do layout "sheet"). Eles não estão aqui e não precisam ser instalados: o Herdr os mantém.

## Quem usa a configuração

Estes mods leem `template.config.json` (veja [PERSONALIZAR](PERSONALIZAR.md)): `agent-control`, `hide-names`, `better-alerts`, `spaces-sidebar`, `factory-home`, `factory-agents`, `factory-sidebar`, `factory-history` e `factory-dashboard` (provedor; o primeiro também contas e ícones), `esteira`, `branch` (provedor) e `factory-folders` (pasta dos projetos). Cada um tem um `config.js` que o instalador preenche. A tela de Configurações (`blue-sky`) edita o arquivo e atualiza esses `config.js` sem reinstalar.

## Escrever o seu

Veja `herdr-app --skill` e o `AGENTS.md` do seu Herdr. Convenções deste repositório:

- Um mod só importa da própria pasta; arquivos compartilhados existem em cópias iguais (`./scripts/sync-shared.sh`).
- Nada de nome de pessoa, de cliente ou de conta dentro do código: vai para a configuração.
- `herdr-app check mods/NOME` antes de instalar.
