# Histórico de versões

As versões seguem [versionamento semântico](https://semver.org/lang/pt-BR/): `maior.menor.correção`.

## [1.4.0] - 2026-12-09

### Novo
- **Várias contas de Codex e de Antigravity**, no mesmo princípio das contas do Claude. Em Configurações > Accounts, os botões `+ Codex` e `+ Antigravity` criam uma conta com pasta própria. O Codex usa `CODEX_HOME`; o Antigravity roda com um `HOME` próprio, com links para `.ssh`, `.gitconfig`, `.config` e `.npmrc`. As contas aparecem na Home e no menu de novo agente.
- Seção **About** nas Configurações, com os créditos, o link do GitHub e o do changelog.

### Atenção
- As contas de Codex e Antigravity são **experimentais**: foram escritas pela documentação e ainda não foram testadas com logins reais. O Histórico e os limites do Dashboard continuam só com as contas do Claude.

## [1.3.0] - 2026-12-09

### Novo
- **Inglês e português.** O painel todo está em inglês por padrão e tem português ao lado. A troca fica em Blue Sky > Appearance > Language (e nas boas-vindas do assistente) e vale na hora. O resumo do dia do Worklog sai no idioma escolhido.
- **Tema claro.** O layout agora traz o par Blue Sky (escuro) e Blue Sky Light (claro) e segue o modo do sistema, ou o que você escolher nas configurações do Herdr. O degradê da Home tem uma versão clara.
- A Home desenha o próprio fundo, cortado como "cover" e preso no canto de baixo à direita, para cada tema usar a sua imagem.

### Corrigido
- Home, Dashboard, Histórico e Configurações tinham o fundo quadrado e sem borda; agora têm canto arredondado e a borda de 1px dos outros painéis.

## [1.2.0] - 2026-12-09

### Novo
- Dashboard: previsão da semana em cada conta ("vai durar?" ou "acaba quinta 14:00"), com uma linha de ritmo parelho na barra.
- Dashboard: seção **Onde foi o uso**, com tokens por dia, projeto e modelo em 7, 30 ou 90 dias e a comparação com o período anterior. Soma todas as contas lendo as conversas do Claude Code; o texto delas não é guardado.
- Pasta `blue-sky/` no formato do herdr.dev (layout, mods, receita e imagem), com o tópico `herdr-layout`.

## [1.1.0] - 2026-12-08

### Novo
- Assistente de boas-vindas em passos: verificação da máquina, projetos, contas do Claude e o que ligar, com foto de cada ferramenta.
- Botão **Assistente inicial** na tela de Configurações, para refazer.

### Corrigido
- Pedir o assistente de novo não empilha mais janelas.
- Antigravity: a barra lateral, as abas e o Worklog passam a mostrar o título da conversa (lido do `agy`), em vez de "Antigravity" e do endereço do terminal ("t30").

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
