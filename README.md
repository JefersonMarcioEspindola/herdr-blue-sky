# Herdr Template

Uma configuração pronta do [Herdr](https://herdr.dev) para você instalar e adaptar: 41 mods, 7 layouts, temas e um instalador para macOS, Linux e Windows.

Nada aqui é amarrado a uma pessoa. Suas contas do Claude Code, os ícones dos workspaces, a pasta dos projetos e o provedor (GitHub, GitLab ou Bitbucket) ficam em **um arquivo de configuração**. Cada um faz o seu fork ou a sua camada por cima, sem mexer no código.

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

## Começar em 3 passos

**1. Baixe.** Clone, ou use **Code → Download ZIP** (não precisa de conta nem de `git`).

**2. Instale.** Dentro da pasta:

```sh
./install.sh                                                  # macOS e Linux
```
```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1        # Windows
```

O instalador pergunta o perfil:

| Perfil | O que instala | Precisa de |
| --- | --- | --- |
| `essencial` | Painéis, aba **Branch** com grafo de commits, popup de configuração, notificações | O Herdr e o `git` |
| `completo` | Tudo: Esteira (issues e PRs), Dashboard, uso das contas do Claude, Histórico | Python 3 e a CLI do seu provedor (`gh`, `glab`) |

**3. Escolha o layout.** Reinicie o Herdr (ou rode `herdr-app do layout.switch --name essencial`) e responda o popup de primeira vez: pasta dos projetos e provedor.

| Layout | O que é | Perfil |
| --- | --- | --- |
| `essencial` | O padrão do Herdr mais as abas Branch e o popup de configuração | essencial |
| `esteira` | O `essencial` mais a aba Esteira (issues e PRs) | completo |
| `factory` | O completo: Home, Dashboard, Histórico, contas do Claude, ícones dos workspaces | completo |
| `main`, `main-names` | O layout padrão do Herdr; o segundo com apelidos para esconder nomes ao gravar a tela | essencial |
| `terminals` | Barra superior com seletor de Space e abas, estilo terminal | essencial |
| `win98` | O "Herdr 98", uma brincadeira em visual Windows 98 | essencial |

Mais detalhes, Windows, atualizar e problemas comuns: [docs/INSTALAR.md](docs/INSTALAR.md).

## Deixar do seu jeito

Tudo o que é pessoal está em `template.config.json` (o instalador cria um a partir do exemplo):

```json
{
  "provider": "github",
  "projectsRoot": "~/Projects",
  "accounts": [{ "id": "pessoal", "name": "Pessoal", "dir": null, "letter": "P" }],
  "spaceIcons": {},
  "esteira": { "inProgressLabel": "em-andamento" }
}
```

Troque `provider` por `gitlab`, `bitbucket` ou `none`, liste suas contas do Claude Code, ponha ícones nos seus workspaces. Depois de editar, rode o instalador de novo. Cada campo está em [docs/PERSONALIZAR.md](docs/PERSONALIZAR.md).

## Para quem usa outro provedor ou outro fluxo

| Eu uso… | Faça |
| --- | --- |
| GitLab | `"provider": "gitlab"` e `glab auth login`. [PROVEDORES](docs/PROVEDORES.md) |
| Bitbucket | `"provider": "bitbucket"` e o app password no `~/.netrc`. [PROVEDORES](docs/PROVEDORES.md) |
| Nenhum provedor, só `git` | `"provider": "none"` e o perfil `essencial`: você fica com o grafo da Branch |
| Gitea, Azure DevOps, outro | Escreva um adaptador de ~40 linhas. [PROVEDORES](docs/PROVEDORES.md#adicionar-outro-provedor-gitea-azure-devops-forgejo) |
| Foco em CI/CD e pipelines | Receita em [FORK](docs/FORK.md#quero-uma-tela-voltada-a-cicd) |
| Várias contas do Claude Code | Liste em `accounts`; veja o uso de cada uma no Dashboard |
| Quero só a minha configuração por cima | `./install.sh --overlay ../minha-camada`. [FORK](docs/FORK.md) |

## Guias

| Guia | Para quê |
| --- | --- |
| [INSTALAR](docs/INSTALAR.md) | Instalar, atualizar, desinstalar, Windows, problemas comuns |
| [PERSONALIZAR](docs/PERSONALIZAR.md) | Todos os campos do `template.config.json` |
| [PROVEDORES](docs/PROVEDORES.md) | GitHub, GitLab, Bitbucket e como adicionar outro |
| [FORK](docs/FORK.md) | Fazer o seu fork ou a sua camada, e adaptar para CI/CD |
| [MODS](docs/MODS.md) | O que cada um dos 41 mods faz e do que depende |
| [DASHBOARD](docs/DASHBOARD.md) | O mod `herdr-dashboard`: limites do Claude Code e visão do GitHub |
| [esteira-guia.md](esteira-guia.md) | Regras para os seus agentes criarem issues e PRs que a Esteira entende |
| [CONTRIBUTING](CONTRIBUTING.md) | Testar, verificar e mandar mudanças |

## O que está testado

- **macOS com GitHub:** é como o autor usa, todos os mods.
- **GitLab e Bitbucket:** os adaptadores estão escritos a partir da documentação das ferramentas e **ainda não foram testados** com uma conta real. Se algo vier diferente, o ajuste é em um arquivo só ([`provider.js`](mods/esteira/provider.js)). Relatos e correções são bem-vindos.
- **Linux e Windows:** o instalador e os mods de painel devem funcionar; vários mods do perfil `completo` ainda chamam `sh` e `python3`, então no Windows use o perfil `essencial` (ou WSL). O `install.ps1` ainda não foi executado em uma máquina Windows.

## O que tem na pasta

```
mods/                    os 41 mods (cada pasta é um mod do Herdr)
layouts/                 os 7 layouts
themes/  icons/          cores e ícones
docs/                    guias e imagens
scripts/                 verificar.sh (confere tudo) e sync-shared.sh (cópias iguais)
template.config.example.json   o ponto de partida da sua configuração
install.sh  install.ps1  instaladores
esteira-guia.md          regras de issue e PR para os seus agentes
```

## Licença

[MIT](LICENSE). Parte dos mods deriva dos mods do Herdr (Apache-2.0): veja [NOTICE](NOTICE). Os ícones em `icons/` trazem as licenças na própria pasta.
