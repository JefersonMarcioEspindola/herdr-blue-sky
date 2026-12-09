# Worklog

O que os agentes do Herdr fizeram, dia a dia. Inspirado no Agent Report Umlando (plugin do Orca), só no tema do layout.

| Parte | Onde | Como abrir |
|---|---|---|
| Painel | lado direito, aba **Worklog** | botão Worklog na barra de abas, ou o contador "N hoje" na barra de status |
| Gravador | bloco `worklog-status` da barra de status | grava sozinho; **se sair do layout, nada é registrado** |

## Relato dos agentes (opcional)
    claude mcp add --scope user worklog -- python3 -I ~/.config/herdr-app/mods/worklog/report.py
Depois cole `AGENTS.md` desta pasta no CLAUDE.md. Com várias contas do Claude, repita o comando em cada uma
(`CLAUDE_CONFIG_DIR=~/.claude-trabalho claude mcp add ...`).

## Dados
`~/.config/herdr-app/worklog/<dia>.json` (um por dia), `summaries/` e `inbox/`. Tudo local.
O resumo ("Summarize") só roda quando você clica, com o modelo escolhido na tela de Configurações:
no automático, o mais leve do agente selecionado na Home. Pelo Claude Code é `claude -p`, sem ferramentas
e sem salvar no histórico; o texto vai para a Anthropic. Pelo Antigravity é `agy -p`, em sandbox; o texto
vai para o Google e a conversa pode ficar no histórico dele. Nos dois, gasta um pouco do limite da conta.

## Limites
- Só registra com o Herdr aberto no layout que tem o gravador.
- Commits e arquivos vêm do git local pelo horário: dois agentes no mesmo repositório ao mesmo tempo veem os mesmos commits.
- Agentes de outra máquina são registrados sem dados do git.
