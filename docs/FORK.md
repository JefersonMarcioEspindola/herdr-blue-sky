# Fazer o seu fork (ou a sua camada)

Este repositório é um ponto de partida. Cada pessoa trabalha de um jeito: um usa GitHub e issues, outro usa GitLab e pipelines, outro quer a tela voltada a CI/CD. Há dois caminhos, e dá para combinar.

## Caminho 1: uma camada por cima (a opção mais simples)

Não mexe no template: você guarda **só o que é seu** em outro repositório (pode ser privado) e o instalador aplica por cima.

```
minha-camada/
  template.config.json     # provedor, contas, pasta dos projetos, ícones dos workspaces
  space-icons/             # as imagens citadas em spaceIcons
  keys.json                # seus atalhos
  settings.json            # tamanho de fonte, zoom, som
  AGENTS.local.md          # notas para os seus agentes
  themes/  layouts/        # opcional: cores e layouts seus (sobrescrevem os do template)
```

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
./herdr-blue-sky/install.sh --overlay ./minha-camada --perfil completo
```

A ordem é: mods e layouts do template → seus `themes/`, `layouts/`, `space-icons/`, `keys.json`, `settings.json`, `AGENTS.local.md`. Atualizar o template depois é um `git pull` e o mesmo comando.

Um exemplo real: o autor mantém uma camada privada com 4 contas do Claude Code, ícones de clientes e a pasta `~/Desktop`; nada disso vai para o público.

## Caminho 2: fork do template

Faça o fork quando você quer **mudar o comportamento**, não só a configuração: trocar a Esteira por outra tela, mexer no layout, escrever um mod.

1. Fork no GitHub (ou importe para o GitLab/Bitbucket).
2. Mude o que quiser em `mods/` e `layouts/`.
3. Se mexer em um arquivo que existe em várias cópias (`provider.js`, `accounts.js`, `alias.js`, `models.js`), edite a cópia oficial e rode `./scripts/sync-shared.sh`.
4. Teste com `herdr-app check mods/NOME` e rode `./scripts/verificar.sh`, que confere todos os mods, as cópias compartilhadas e se sobrou dado pessoal.
5. Instale com `./install.sh`. Combine com o caminho 1: o fork é o código, a camada é a sua configuração.

Para puxar novidades do original: `git remote add upstream https://github.com/JefersonMarcioEspindola/herdr-blue-sky && git pull upstream main`.

## Receitas

### "Uso GitLab" ou "uso Bitbucket"

Troque `provider` em `template.config.json`. Veja [PROVEDORES](PROVEDORES.md); se o adaptador falhar com a sua instalação, o conserto é em `mods/esteira/provider.js`.

### "Não uso nenhum provedor"

`"provider": "none"` e o perfil `essencial`. Você fica com arquivos, mudanças e notificações. A aba Branch (só `git`) é instalada, mas o único layout pronto que a mostra é o `blue-sky`.

### "Quero uma tela voltada a CI/CD"

A Esteira mostra o fluxo de trabalho por issues e PRs. Para um fluxo de pipelines, o caminho é um mod seu, e o provedor já tem metade do trabalho feita:

1. Copie `mods/esteira` para `mods/pipelines` e mude o `title` em `mod.json`.
2. Em `provider.js`, acrescente uma função `pipelines(exec, cwd)` por provedor. Exemplos de comando: `gh run list --json databaseId,name,status,conclusion,headBranch,url,createdAt` (GitHub) e `glab ci list -F json` (GitLab). Devolva `[{ id, name, branch, status, url, createdAt }]`.
3. Em `main.js`, troque a leitura (`read`) por `provider.pipelines(...)` e desenhe as linhas com status (a Esteira já tem o desenho de lista, ícones e tempo relativo para copiar).
4. Acrescente um bloco `{ "id": "pipelines", "type": "block", "content": { "mod": "pipelines" } }` no `panel-body` de um layout (veja `layouts/blue-sky.json`).
5. `./scripts/sync-shared.sh`, `herdr-app check mods/pipelines`, instale.

O cartão da aba Branch já mostra o resultado dos checks do PR (`N checks falhando`, `checks ok`) para os provedores que o informam.

### "Quero outras contas, outros ícones, outra pasta"

Só configuração: [PERSONALIZAR](PERSONALIZAR.md).

### "Quero ver o uso do modelo"

O mod `agent-control` (painel do agente) mostra modelo, effort e quanto da sessão foi usado; o chip no cabeçalho do painel (`pane-names`) mostra modelo, % e a janela de 5 horas; o `factory-dashboard` junta o uso de todas as contas. Para o Claude Code, as contas vêm de `accounts` em `template.config.json`.
