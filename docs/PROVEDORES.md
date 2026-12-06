# Provedores: GitHub, GitLab, Bitbucket e outros

O Herdr não fala com o GitHub por conta própria. Três partes leem o seu provedor:

- **`branch`**: o cartão do pull request da branch em foco (estado, review, checks do CI).
- **`esteira`**: as issues e PRs do repositório (agora, fila, entregue).
- **`herdr-dashboard` e `factory-dashboard`**: contribuições, pull requests e lista de repositórios da sua conta (veja [o que muda em cada provedor](#o-dashboard-em-cada-provedor)).

Os dois chamam uma camada única, [`mods/esteira/provider.js`](../mods/esteira/provider.js), que devolve sempre o mesmo formato. O resto do código não sabe qual provedor está por trás.

Escolha o provedor em `template.config.json`:

```json
{ "provider": "gitlab" }
```

e rode o instalador de novo.

## Situação de cada um

| `provider` | Ferramenta | Cartão do PR | Esteira | Estado |
| --- | --- | --- | --- | --- |
| `github` | [`gh`](https://cli.github.com) (`gh auth login`) | PR, review e checks | Issues, PRs abertos e mergeados, GIF do PR | Testado |
| `gitlab` | [`glab`](https://gitlab.com/gitlab-org/cli) (`glab auth login`) | MR e status do pipeline | Issues, MRs abertos e mergeados | Escrito pela documentação, **não testado** |
| `bitbucket` | `curl` + app password no `~/.netrc` | PR da branch, sem checks | Issues (se o rastreador estiver ligado) e PRs | Escrito pela documentação, **não testado** |
| `none` | | desligado | desligado | O grafo da Branch continua |

O grafo de commits só usa o `git`: funciona em qualquer provedor, e até sem nenhum.

### GitLab

```sh
glab auth login
```

O mod usa `glab repo view`, `glab issue list`, `glab mr list` e `glab mr view`, todos com `-F json`. Se o seu GitLab é próprio (self-hosted), o `glab` já guarda o host no login.

### Bitbucket Cloud

Crie um *app password* com leitura de repositórios, issues e pull requests e ponha no `~/.netrc`:

```
machine api.bitbucket.org login SEU_USUARIO password SEU_APP_PASSWORD
```

(`chmod 600 ~/.netrc`.) O `curl` lê o arquivo sozinho: a senha não vai para nenhum arquivo do projeto. O Bitbucket não tem labels; a Esteira trata a issue em estado `open` como "em andamento" e `new` como fila.

### O Dashboard em cada provedor

O Dashboard escolhe o script pelo `provider` do `template.config.json`: `github.py`, `gitlab.py` ou `bitbucket.py`, na pasta do mod. Os três devolvem o mesmo JSON, então a tela é a mesma.

| | GitHub | GitLab | Bitbucket |
| --- | --- | --- | --- |
| Login | `gh auth login` | `glab auth login` | app password no `~/.netrc` ou `BITBUCKET_USER` e `BITBUCKET_APP_PASSWORD` |
| Calendário de contribuições | o do próprio GitHub | calculado pelos seus eventos (no máximo ~1000 recentes) | **não existe**: a seção some |
| PRs abertos e mergeados em 7 dias | sim | sim | sim |
| "Esperando seu review" | sim | sim | **vazio** (a API só lista por repositório) |
| Checks do CI no PR | sim | sim, se a listagem trouxer o pipeline | **não** |
| Decisão de review (aprovado, pediram mudança) | sim | **não** | **não** |
| Linguagem do repositório | sim | **não** | sim |
| Estado | **testado** | escrito pela documentação, **não testado** | escrito pela documentação, **não testado** |

Com `"provider": "none"` a seção do provedor não aparece, só o uso das contas do Claude.

`python3 scripts/test-dashboard-providers.py` confere, com respostas simuladas, que `gitlab.py` e `bitbucket.py` devolvem o formato que a tela lê. Isso não prova que a API real responde igual: se você testar com uma conta de verdade e algo vier diferente, o ajuste é só no script do provedor. A cópia oficial fica em `mods/herdr-dashboard`; rode `scripts/sync-shared.sh` para copiar para o `factory-dashboard`.

## Adicionar outro provedor (Gitea, Azure DevOps, Forgejo…)

Abra `mods/esteira/provider.js`. Cada provedor é um objeto com duas funções:

```js
const meuProvedor = {
  cli: "tea",
  // issues e PRs do repositório da pasta `cwd`
  async readRepo(exec, cwd, max) {
    // ... rode a CLI (ou o curl) e devolva:
    return {
      repo:   { name, nameWithOwner, url },
      issues: [{ number, title, body, url, updatedAt, labels: [{ name }] }],
      open:   [{ number, title, body, url, updatedAt, isDraft }],
      prs:    [{ number, title, body, url, mergedAt }],   // os mergeados
    };
    // ou { error: "texto que a pessoa vai ler" }
  },
  // o PR da branch atual
  async currentPr(exec, cwd) {
    return { pr: { number, title, url, state: "OPEN", isDraft: false, reviewDecision: null,
                   statusCheckRollup: [{ conclusion: "SUCCESS" }] }, note: undefined };
    // sem PR: { pr: null, note: "Esta branch não tem pull request." }
  },
};
```

Registre no mapa `BY_NAME` no fim do arquivo (`meuprovedor: meuProvedor`), ponha `"provider": "meuprovedor"` na configuração e espalhe a cópia para o `branch`:

```sh
./scripts/sync-shared.sh
herdr-app check mods/esteira && herdr-app check mods/branch
```

`statusCheckRollup` aceita itens com `conclusion` (`SUCCESS`, `FAILURE`, `ERROR`, `TIMED_OUT`, `CANCELLED`) ou `status` (`IN_PROGRESS`, `PENDING`): é o que o cartão usa para dizer "N checks falhando" ou "checks ok".

## Dica: peça ao seu agente

Dentro do Herdr, com o repositório aberto:

```
Leia docs/PROVEDORES.md e mods/esteira/provider.js e adicione um provedor para <o que você usa>.
```
