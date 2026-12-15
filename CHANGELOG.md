# Histórico de versões

As versões seguem [versionamento semântico](https://semver.org/lang/pt-BR/): `maior.menor.correção`.

## [2.2.0] - 2026-12-15

### Novo
- **Tradução completa para português**: barra lateral, Worklog (dias da semana e meses), Backlog, Branch, Changes, Files e o painel de Modelo.

### Corrigido
- **Nova sessão**: o Space escolhido à mão agora vale até a sessão começar, mesmo que você troque a pasta depois.

## [2.1.1] - 2026-12-15

### Corrigido
- **Worklog parava de gravar** sem o rodapé de status no layout. Agora o layout traz um gravador invisível e o registro do dia continua mesmo sem o chip.

## [2.1.0] - 2026-12-13

### Novo
- **Botão de Modelo** na barra de abas: uma bolinha à esquerda com a logo do agente da aba (Claude Code ou Antigravity). O clique abre um painel logo embaixo para trocar o modelo e o esforço e ver os limites do plano e o uso da sessão.
- **Hover nos Spaces**: passar o mouse numa sessão mostra o título inteiro.
- **README refeito do zero**, mais didático, com imagens novas de todos os painéis, do assistente e das configurações.

## [2.0.0] - 2026-12-12

Visual novo, mais limpo: menos caixas, menos linhas e menos ruído em volta do terminal.

### Novo
- **Lateral esquerda simples.** "New session" no lugar da Home, "Overview" no lugar do Dashboard, e no rodapé só "Blue Sky" e "Settings". Sem a linha da conta e sem "Add machine". A lista de Spaces ficou só com nomes, ícone de pasta e uma bolinha na cor da IA de cada sessão (laranja Claude, azul Gemini e Antigravity, verde Codex).
- **A lateral esconde por inteiro**, com um botão para abrir no canto de cima.
- **Barra de cima flutuante**: uma cápsula com as abas e outra com o "+" e os painéis, só com ícones e dica ao passar o mouse.
- **Terminal e painéis sem caixa**: o terminal, a lateral e o painel da direita ocupam a altura toda, no mesmo preto da barra. O painel não tem mais linha embaixo do título.
- **Blue Sky Settings em popup**, com a lista de seções à esquerda e a troca de aparência e de tema dentro dele.
- **New session** com o degradê atrás da janela toda. Nela, e na Overview, no History e no Blue Sky, só a lateral esquerda aparece: nada de abas nem de painel da direita.
- **Overview redesenhada**: cartões das contas maiores e sem clique, um cartão do Antigravity (conversas dos últimos 7 dias e salvas; ele não mostra limite de assinatura), e "Projects" e "Models" com 4 linhas e caixas do mesmo tamanho. Sem a lista "All repositories".
- **Menu "+"** refeito: só mostra os agentes instalados, uma linha por conta do Claude.
- Sem imagens de projeto: todos os lugares usam o ícone de pasta.

### Corrigido
- A Home no tema claro desenha o próprio céu claro e a faixa de cima fica sólida.
- Com os nomes escondidos, a Overview não mostra mais o título da última conversa do Antigravity nem a nota das contas.

### Atenção
- Mudança grande de layout: quem tinha mexido em `layouts/blue-sky.json` deve conferir o arquivo novo. O botão da lista "Add machine" saiu da lateral; ainda dá para abrir pelo menu.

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
