# Histórico de versões

As versões seguem [versionamento semântico](https://semver.org/lang/pt-BR/): `maior.menor.correção`.

## [1.1.0] - 2026-12-08

### Novo
- Assistente de boas-vindas em passos: verificação da máquina, projetos, contas do Claude e o que ligar, com foto de cada ferramenta.
- Botão **Assistente inicial** na tela de Configurações, para refazer.

### Corrigido
- Pedir o assistente de novo não empilha mais janelas.

## [1.0.0] - 2026-12-08

Primeira versão numerada. O repositório passa a se chamar **herdr-blue-sky** (antes `herdr-template`).

### Novo

- Tela de **Configurações**, aberta pelo canto da Home: verificação da máquina, provedor, pasta dos projetos, contas do Claude, modelo do resumo, o que mostrar e ocultar nomes.
- Resumo do dia pelo Claude Code ou pelo Antigravity, no modelo que você escolher; no automático, o mais leve.
- Dashboard redesenhado.
- Changes com arquivos por pasta, filtro, marca de "visto" e copiar caminho.
- Layout `blue-sky` com Home, Dashboard, Histórico, Changes, Branch, Backlog e Worklog.

### Mudanças

- A caixa da Home cresce com o texto, até cerca de 600 px, e rola por dentro.
- Chats abertos pela Home não recebem mais nome fixo: a aba segue o título que o agente dá à conversa.
- Shift+Enter quebra a linha; Enter envia.
