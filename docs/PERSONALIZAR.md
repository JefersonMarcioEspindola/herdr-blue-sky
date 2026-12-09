# Personalizar: `template.config.json`

> **O jeito fácil:** na Home, botão **Configurações**. A tela edita este arquivo e aplica na hora, sem reinstalar. O que vem abaixo é para quem prefere editar à mão ou usa o perfil `essencial`.

Um arquivo só guarda o que muda de pessoa para pessoa. O instalador o copia para `~/.config/herdr-app/template.config.json` (se ainda não existir) e escreve o conteúdo em cada mod que o usa. Por isso, **depois de editar à mão, rode o instalador de novo**.

Sem o arquivo, tudo usa o padrão: uma conta do Claude Code, GitHub, sem ícones.

```json
{
  "provider": "github",
  "projectsRoot": "~/Projects",
  "accounts": [
    { "id": "pessoal", "name": "Pessoal", "dir": null, "letter": "P" },
    { "id": "trabalho", "name": "Trabalho", "dir": ".claude-trabalho", "letter": "T" }
  ],
  "spaceIcons": {
    "meu projeto": "meu-projeto",
    "logo escuro": { "file": "logo-escuro", "bg": "#ffffff" }
  },
  "dashboardNote": "Pessoal e Trabalho dividem o mesmo limite.",
  "esteira": { "inProgressLabel": "em-andamento" },
  "worklog": { "model": "auto" }
}
```

## Campos

**`provider`**: de onde vêm issues e pull requests. `github` (CLI `gh`), `gitlab` (`glab`), `bitbucket` (API com `curl`) ou `none` (desliga o cartão do PR e a Esteira; o grafo da Branch continua). Detalhes e como adicionar outro: [PROVEDORES](PROVEDORES.md).

**`projectsRoot`**: a pasta onde ficam seus projetos. Usada pela lista de pastas ao abrir uma sessão e pelo "+ novo agente". O assistente inicial também grava isso; o que você escolher nele vale mais do que este campo.

**`accounts`**: as contas do Claude Code. Cada uma é uma pasta de configuração na sua home (`CLAUDE_CONFIG_DIR`).

| Campo | O que é |
| --- | --- |
| `id` | Nome interno, sem espaços |
| `name` | Como aparece (menu, Dashboard, dica da marca) |
| `dir` | Pasta dentro da home, como `.claude-trabalho`; `null` é a conta padrão (`~/.claude`) |
| `letter` | A letra da marca ao lado de cada sessão |

A primeira da lista é a padrão. As contas alimentam o uso do modelo (limites de 5 horas e da semana, no chip do painel e no Dashboard), o seletor "Claude / Conta" e o Histórico.

**`spaceIcons`**: imagens dos seus workspaces. A chave é o nome do workspace em minúsculas; o valor é o nome do arquivo (sem `.png`) em `space-icons/`, ou `{ "file": "...", "bg": "#ffffff" }` quando o logo é escuro e precisa de fundo. As imagens ficam em `~/.config/herdr-app/space-icons/`, com 64 a 128 px.

**`dashboardNote`**: uma frase opcional embaixo do uso das contas no Dashboard (por exemplo, duas contas que dividem o mesmo limite). `null` esconde.

**`esteira.inProgressLabel`**: a label que marca uma issue como "em andamento". Muda o que a Esteira mostra em AGORA e em FILA. No Bitbucket, que não tem labels, o estado `open` da issue faz esse papel.

**`worklog.model`**: quem faz o resumo do dia. `auto` (o mais leve do agente selecionado na Home), `off` (esconde o botão), `claude:NOME` (como `claude:sonnet`) ou `agy:ID` (um id da lista `agy models`).

O que mostrar e o ocultar nomes não ficam neste arquivo: são chaves da tela de Configurações, guardadas pelo próprio Herdr.

## Tema claro e escuro

O layout declara `"theme": { "light": "blue-sky-light", "dark": "blue-sky" }` e o Herdr escolhe pelo modo do sistema (ou pelo `appearance` do `settings.json`). As cores estão em `themes/blue-sky.json` e `themes/blue-sky-light.json`; troque ali para mudar a paleta. A imagem da Home de cada tema fica em `mods/factory-home/`: `halftone-blue-soft.png` no escuro e `halftone-light.png` no claro (o `halftone-light.py` gera a clara, com Pillow).

## O que não está no arquivo

- **Atalhos:** `keys.json`.
- **Cores e aparência:** `themes/` e `settings.json`.
- **Layouts:** `layouts/*.json`.
- **Notas para os agentes:** `AGENTS.local.md`.

Todos podem ir na sua camada ([FORK](FORK.md)).
