# Esteira: como os agentes trabalham com issues e PRs

Fonte única das regras. O painel Esteira do Herdr (aba "Esteira") lê o seu provedor e mostra o que
você escrever. Vale para qualquer agente (Claude Code, Codex, Antigravity).

> Os comandos abaixo são do **GitHub** (`gh`). No GitLab troque por `glab issue create`, `glab mr create` e `glab label list`;
> no Bitbucket, issues e PRs vão pela interface web ou pela API. A label de "em andamento" é a de `esteira.inProgressLabel`
> em `template.config.json`. Para os agentes lerem este arquivo, aponte para ele no `AGENTS.md` ou `CLAUDE.md` da sua máquina.

**Princípio:** o padrão do repo manda. A Esteira só define um formato quando o repo não tem nenhum.
Cada empresa trabalha de um jeito, e a issue ou o PR que você abre tem que parecer escrito por quem é do time.

## Antes de tudo
- A pasta precisa ser um repo com remote no GitHub e o `gh` logado (`gh auth status`). Se não for, avise e pare.
- **Pergunte antes de criar issue ou PR** (é visível para quem tem acesso ao repo). Mostre o texto e espere o ok.
- Nunca faça merge. Nunca coloque senha, chave, token, dado de cliente ou informação interna de empresa em issue, PR ou GIF.

## 0. Descobrir o padrão do repo (sempre, antes de escrever)
Procure nesta ordem e use o que achar. O repo é o do remote (`gh repo view --json nameWithOwner`), mesmo que a
pasta atual seja a pasta pai.

1. **Templates:** `.github/ISSUE_TEMPLATE/*` (ou `.github/ISSUE_TEMPLATE.md`) e `.github/pull_request_template.md`.
2. **Regras escritas:** `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` e `docs/` do repo. Leia o que fala de issue, PR, commit,
   branch, label, QA e estilo de escrita. Elas vencem qualquer instrução global, inclusive a de co-autoria de commit.
3. **Labels:** `gh label list`. Use só labels que existem.
4. **Issues recentes:** `gh issue list --state all --limit 10 --json number,title,labels`. Copie o formato do título e das labels.

Diga em uma linha o que você achou antes de escrever ("repo com 4 templates, labels de tipo e QA, título `[Área] tipo: texto`"
ou "repo sem padrão, uso o da Esteira").

## 1a. Repo COM padrão (templates e regras escritas)
- Escolha o template do tipo certo (bug, melhoria, tarefa técnica...). Se não ficar claro, pergunte qual.
- Use do template: o prefixo do título (`bug: `, `melhoria: `, `chore: `), as labels do cabeçalho e **todas as seções, na ordem e com os mesmos títulos**.
  Preencha de verdade (tire os comentários `<!-- -->`); o que não se aplica, escreva "não se aplica", não apague a seção.
- Siga as regras de triagem do template (ex.: manter exatamente uma label de QA) e as do `AGENTS.md`.
- Critérios de aceite como lista de tarefas (`- [ ]`): o painel Esteira usa isso para mostrar o progresso.
- Dado de pessoa real nunca entra; use dados de teste.

## 1b. Repo SEM padrão (projeto pessoal ou novo)
Corpo neste formato (títulos em inglês, texto em português):

```
## What
O que muda e por quê, em 2-3 linhas.

## Done when
- [ ] critério verificável 1
- [ ] critério verificável 2
```

Título curto descrevendo o resultado. Critérios que dá para conferir olhando o resultado, não "melhorar X".

## 2. Criar
`gh issue create --title "..." --body-file <arquivo> --label "..."` (arquivo, para não quebrar aspas).
Sem a label `em-andamento`, ela entra na **FILA** do painel.

## 3. Começar a trabalhar
- Escolha a issue (a mais antiga da fila, ou a que o usuário disse).
- Marque como em andamento com a label `em-andamento` (só **uma** por Space). Ela vira **AGORA**.
  - Repo sem padrão: pode criar a label (`gh label create em-andamento --color FBCA04`).
  - Repo de empresa: **pergunte antes de criar uma label nova**. Se não puder, siga sem ela (a issue fica na FILA) e avise.
- Branch no padrão do repo; sem padrão, `issue-<n>-<slug-curto>`.

## 4. Implementar
Faça só o que a issue pede. Confira cada critério e marque no corpo da issue quando estiver pronto.
Commits seguem a regra do repo (autor, formato, sem atribuição de IA quando o repo proibir).

## 5. Prova visual (antes de abrir o PR)
Todo PR que muda algo que se vê leva **uma imagem de como ficou**, para quem revisa não precisar rodar na máquina.
Screenshot basta; GIF quando o valor está no movimento (animação, fluxo de várias telas).

1. Suba o app local com dados de teste. Nunca capture dado real de pessoa ou de cliente.
2. Capture a tela em `docs/demos/issue-<n>.png` (ou `.gif`). Use o que o projeto já tem: Playwright, o navegador que você
   já usa, `screencapture` no macOS. Um GIF precisa do `ffmpeg`.
3. Rota com login: use conta de teste (ou `--storage state.json`). Nunca credencial real em arquivo ou no PR.
4. Se não der para capturar, **diga e peça ao usuário**. Não abra o PR fingindo que tem prova.
5. Mudança sem parte visual (lib, teste, docs): escreva "sem mudança visual" no corpo do PR. Não invente imagem.
6. Commite a imagem no branch do PR (`docs/demos/`) e use no corpo:
   `![demo](https://github.com/<owner>/<repo>/raw/<branch>/docs/demos/issue-<n>.png)`.
   O painel Esteira baixa essa imagem pela API do GitHub com o login do `gh`, então funciona em repo privado,
   e ela aparece em EM REVISÃO e depois em ENTREGUE.

## 6. Abrir o PR
- Repo com `pull_request_template.md`: preencha o template inteiro. Use a palavra de vínculo que o repo manda
  (ex.: `Refs #N` para manter a issue aberta; `Closes #N` só quando o repo disser que pode).
- Repo sem template: título claro, corpo com `Closes #<n>` e um resumo curto.
- **A prova visual do passo 5:** a primeira imagem do corpo vira a miniatura em EM REVISÃO e ENTREGUE.
  Se o repo tiver regra própria para evidências de PR, ela vem primeiro.
- `gh pr create --title "..." --body-file <arquivo>`. Depois tire a label `em-andamento` da issue.

## 7. Revisão
Se o usuário pedir revisão do Codex ou de outro agente, rode antes de chamar o usuário e traga o resultado junto.
O merge é sempre do usuário. Depois do merge o PR aparece em **ENTREGUE** com o GIF.

## Estilo de texto
Escreva no idioma e no estilo do repo. Direto, sem enfeite.
