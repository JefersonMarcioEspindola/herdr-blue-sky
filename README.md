# Herdr Template

Uma configuração pronta do [Herdr](https://herdr.dev). Você instala, escolhe um layout e ajusta ao seu jeito.

Vem com 38 mods, 5 layouts, temas e instalador para macOS, Linux e Windows. Funciona com GitHub, GitLab, Bitbucket ou só `git`.

<p align="center"><img src="docs/setup.png" alt="Popup de configuração inicial" width="520"></p>

## Instalar

**1. Baixe.** Use `git clone` ou **Code → Download ZIP**. Não precisa de conta.

**2. Rode o instalador** dentro da pasta:

```sh
./install.sh
```

No Windows (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

**3. Reinicie o Herdr.** Um popup pergunta onde ficam seus projetos e qual provedor você usa. Pronto.

> Problemas? Veja [docs/INSTALAR.md](docs/INSTALAR.md).

### Qual perfil escolher?

O instalador pergunta. Na dúvida, comece pelo **essencial**.

| | `essencial` | `completo` |
| --- | --- | --- |
| Painéis, Changes, popup de configuração, notificações | sim | sim |
| Home, Dashboard, Histórico, Backlog, Worklog, uso do Claude | não | sim |
| Layout pronto | `main` | `blue-sky` |
| Precisa de | `git` | Python 3 e `gh`, `glab` ou app password do Bitbucket |

A aba **Branch** só precisa de `git` e é instalada nos dois perfis, mas o único layout pronto que a mostra é o `blue-sky`.

## O que você vê

### Barra lateral

| Changes | Branch | Backlog | Worklog |
| :---: | :---: | :---: | :---: |
| ![Changes](docs/changes.png) | ![Branch](docs/branch.png) | ![Backlog](docs/backlog.png) | ![Worklog](docs/worklog.png) |

- **Changes:** arquivos por pasta, diff com quebra de linha, filtro, marca de "visto" e copiar caminho.
- **Branch:** grafo de commits e o cartão do pull request.
- **Backlog:** issues e pull requests em andamento, em revisão, na fila e entregues.
- **Worklog:** o que os agentes fizeram em cada dia, com resumo pelo Claude Haiku.

### Home

Descreva a tarefa, escolha agente, pasta e Space. **Enter** envia, **Shift+Enter** quebra a linha.

![Home](docs/home.png)

### Dashboard

Uso das contas do Claude Code, dias trabalhados e pull requests.

![Dashboard](docs/dashboard.png)

### Histórico

Conversas do Claude Code de todas as suas contas. Um clique retoma.

![Histórico](docs/historico.png)

<sub>Todas as imagens usam dados de demonstração.</sub>

## Escolher um layout

Troque quando quiser com `herdr-app do layout.switch --name NOME`.

| Layout | Para quem | Perfil |
| --- | --- | --- |
| `blue-sky` | Tudo: Home, Dashboard, Histórico, barra lateral e contas | completo |
| `main` | O padrão do Herdr | essencial |
| `main-names` | O `main` com apelidos, para gravar a tela sem mostrar nomes | completo |
| `terminals` | Barra superior com Spaces e abas | essencial |
| `win98` | Brincadeira com visual Windows 98 | essencial |

## Deixar do seu jeito

Tudo o que é pessoal fica em um arquivo, `template.config.json`. O instalador cria um a partir do exemplo.

```json
{
  "provider": "github",
  "projectsRoot": "~/Projects",
  "accounts": [{ "id": "pessoal", "name": "Pessoal", "dir": null, "letter": "P" }],
  "spaceIcons": {},
  "esteira": { "inProgressLabel": "em-andamento" }
}
```

- `provider`: `github`, `gitlab`, `bitbucket` ou `none`.
- `projectsRoot`: a pasta onde ficam seus projetos.
- `accounts`: suas contas do Claude Code.
- `spaceIcons`: um ícone para cada workspace.

Depois de editar, rode o instalador de novo. Todos os campos: [PERSONALIZAR](docs/PERSONALIZAR.md).

## Funciona com o meu provedor?

| | GitHub | GitLab | Bitbucket | Só `git` |
| --- | --- | --- | --- | --- |
| Grafo de commits (Branch) | sim | sim | sim | sim |
| Cartão do PR (Branch) | sim | sim* | sim* | não |
| Backlog (issues e PRs) | sim | sim* | sim* | não |
| Dashboard e repositórios | sim | sim* | parcial* | não |

\* Escrito pela documentação, ainda não testado com conta real. No Bitbucket o Dashboard fica sem calendário de contribuições. Detalhes: [PROVEDORES](docs/PROVEDORES.md#o-dashboard-em-cada-provedor).

## Eu uso outra coisa

| Eu uso | O que fazer |
| --- | --- |
| GitLab | `"provider": "gitlab"` e `glab auth login` |
| Bitbucket | `"provider": "bitbucket"` e app password no `~/.netrc` |
| Só `git`, sem provedor | `"provider": "none"` e perfil `essencial` |
| Gitea, Azure DevOps, outro | Escreva um adaptador pequeno ([como](docs/PROVEDORES.md#adicionar-outro-provedor-gitea-azure-devops-forgejo)) |
| CI/CD e pipelines | [Receita no FORK](docs/FORK.md#quero-uma-tela-voltada-a-cicd) |
| Minha configuração por cima, sem fork | `./install.sh --overlay ../minha-camada` ([FORK](docs/FORK.md)) |

## O que está testado

| Ambiente | Situação |
| --- | --- |
| macOS com GitHub | Testado, todos os mods |
| GitLab e Bitbucket | Escrito pela documentação, **ainda não testado** com conta real. Teste automático com respostas simuladas: `python3 scripts/test-dashboard-providers.py` |
| Linux | Deve funcionar, não foi testado |
| Windows | Use o perfil `essencial`. O `install.ps1` ainda não rodou em uma máquina Windows, e vários mods do `completo` usam `sh` e `python3` |

Se algo falhar, abra uma issue. Ajustes de provedor ficam em um arquivo só: [`provider.js`](mods/esteira/provider.js).

## Guias

- [INSTALAR](docs/INSTALAR.md): instalar, atualizar, desinstalar, Windows, problemas comuns
- [PERSONALIZAR](docs/PERSONALIZAR.md): todos os campos do `template.config.json`
- [PROVEDORES](docs/PROVEDORES.md): GitHub, GitLab, Bitbucket e como adicionar outro
- [FORK](docs/FORK.md): seu fork ou sua camada, e CI/CD
- [MODS](docs/MODS.md): o que cada um dos 38 mods faz
- [DASHBOARD](docs/DASHBOARD.md): limites do Claude Code e visão do GitHub
- [esteira-guia.md](esteira-guia.md): regras para seus agentes criarem issues e PRs
- [CONTRIBUTING](CONTRIBUTING.md): testar e mandar mudanças

<details>
<summary>Mapa de pastas</summary>

```
mods/          os 38 mods (cada pasta é um mod)
layouts/       os 5 layouts
themes/ icons/ cores e ícones
docs/          guias e imagens
scripts/       verificar.sh e sync-shared.sh
install.sh  install.ps1   instaladores
template.config.example.json   ponto de partida da sua configuração
```

</details>

## Licença

[MIT](LICENSE). Parte dos mods deriva dos mods do Herdr (Apache-2.0): veja [NOTICE](NOTICE). Os ícones em `icons/` trazem as licenças na própria pasta.
