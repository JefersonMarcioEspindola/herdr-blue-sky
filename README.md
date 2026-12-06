# Herdr Template

Uma configuração completa do [Herdr](https://herdr.dev) para usar como ponto de partida: 41 mods, 7 layouts, temas e um instalador para macOS, Linux e Windows. Nada aqui é amarrado a uma pessoa: contas, ícones, pasta dos projetos e provedor (GitHub, GitLab, Bitbucket) ficam em **um arquivo de configuração**.

## Como fica

**Primeiro uso:** um popup pergunta onde ficam seus projetos e qual provedor você usa (GitHub, GitLab ou Bitbucket).

<p align="center"><img src="docs/setup.png" alt="Popup de configuração inicial" width="520"></p>

**Por dentro**

**Home:** a tela inicial. Você descreve a tarefa, escolhe o agente, a pasta e o Space, e a sessão abre.

![Home do layout factory](docs/home.png)

**Histórico:** as conversas do Claude Code de todas as suas contas; um clique retoma, ou leva até a aba se ela ainda está aberta.

![Histórico de conversas](docs/historico.png)

Aba **Branch**, com o grafo de commits desenhado (lanes coloridas, merges) e o cartão do pull request:

<p align="center"><img src="docs/branch.png" alt="Aba Branch com o grafo de commits" width="360"></p>

**Dashboard:** uso das contas do Claude Code, dias trabalhados e pull requests.

![Dashboard com uso das contas, dias trabalhados e pull requests](preview.png)

**Repositórios:** lista com filtro por dono e busca.

![Lista de repositórios com filtro por dono e busca](docs/repositorios.png)

<sub>Todas as imagens usam dados de demonstração.</sub>

## Começar

Baixe o ZIP (**Code → Download ZIP**, não precisa de conta) ou clone, e rode:

```sh
./install.sh                        # macOS e Linux: pergunta o perfil
```
```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1     # Windows
```

Depois abra o Herdr e escolha um layout (`essencial`, `esteira` ou `factory`). Na primeira vez aparece um popup perguntando onde ficam seus projetos e se você usa GitHub, GitLab ou Bitbucket.

| Perfil | O que instala | Precisa de |
| --- | --- | --- |
| `essencial` | Painéis, aba **Branch** com grafo de commits, popup de configuração, notificações | Só o Herdr e o `git` |
| `completo` | Tudo: Esteira (issues e PRs), Dashboard, uso das contas do Claude, Histórico | Python 3 e a CLI do seu provedor (`gh`, `glab`) |

Passo a passo, Windows e como atualizar: [docs/INSTALAR.md](docs/INSTALAR.md).

## Deixar do seu jeito

Tudo o que é pessoal está em `template.config.json`:

```json
{
  "provider": "github",
  "projectsRoot": "~/Projects",
  "accounts": [{ "id": "pessoal", "name": "Pessoal", "dir": null, "letter": "P" }],
  "spaceIcons": {},
  "esteira": { "inProgressLabel": "em-andamento" }
}
```

Troque `provider` por `gitlab`, `bitbucket` ou `none`, liste suas contas do Claude Code, ponha ícones nos seus workspaces. Cada campo está explicado em [docs/PERSONALIZAR.md](docs/PERSONALIZAR.md).

## Guias

| Guia | Para quê |
| --- | --- |
| [INSTALAR](docs/INSTALAR.md) | Instalar, atualizar, desinstalar, Windows |
| [PERSONALIZAR](docs/PERSONALIZAR.md) | Todos os campos do `template.config.json` |
| [PROVEDORES](docs/PROVEDORES.md) | GitHub, GitLab, Bitbucket, e como adicionar outro (Gitea, Azure DevOps…) |
| [FORK](docs/FORK.md) | Fazer o seu fork ou a sua camada por cima, e adaptar para um fluxo de CI/CD |
| [MODS](docs/MODS.md) | O que cada mod faz e do que depende |
| [DASHBOARD](docs/DASHBOARD.md) | O mod `herdr-dashboard`: limites do Claude Code e visão do GitHub |

## O que está testado

- macOS com GitHub: é como eu uso, todos os mods.
- GitLab e Bitbucket: os adaptadores estão escritos a partir da documentação das ferramentas e **ainda não foram testados** com uma conta real. Se algo vier diferente, o ajuste é em um arquivo só ([`provider.js`](mods/esteira/provider.js)); contribuições são bem-vindas.
- Windows e Linux: o instalador e os mods de painel devem funcionar; vários mods do perfil `completo` ainda chamam `sh` e `python3`, então no Windows use o perfil `essencial` (ou WSL).

## Licença

[MIT](LICENSE). Parte dos mods deriva dos mods do Herdr (Apache-2.0): veja [NOTICE](NOTICE). Os ícones em `icons/` trazem as licenças na própria pasta.
