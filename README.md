# Herdr Dashboard

Mods do [Herdr](https://herdr.dev) que eu uso no dia a dia. O principal mostra em uma tela quanto você já usou do limite de cada conta do Claude Code e o que andou fazendo no GitHub. Os outros estão na tabela abaixo.

<img width="1603" height="939" alt="image" src="https://github.com/user-attachments/assets/704de53c-860e-475d-93da-b25684c6e906" />

![Dashboard com uso das contas, dias trabalhados e pull requests](preview.png)

![Lista de repositórios com filtro por dono e busca](docs/repositorios.png)

<sub>As imagens usam dados de demonstração.</sub>

## Mods

| Mod | O que faz | Precisa de |
| --- | --- | --- |
| `herdr-dashboard` | Uso das contas do Claude Code e visão geral do GitHub em uma tela | `python3`, `gh`, `claude` |
| `branch` | Aba **Branch**: grafo de commits desenhado (lanes coloridas, merges) e o cartão do pull request da branch | Só `git`. O cartão do PR pede `gh` |
| `esteira` | Aba **Esteira**: issues e PRs do repositório (agora, fila, entregue com GIF) | `gh` |
| `setup` | Popup de primeira vez: pasta onde ficam seus projetos e se você usa GitHub. Reabre por "Configurar Herdr" na paleta | Nada |

O layout [`layouts/branch.json`](layouts/branch.json) junta `branch`, `esteira` e `setup` ao layout padrão. Para usá-lo, instale esses três.

| Aba Branch | Configuração inicial |
| --- | --- |
| ![Aba Branch](docs/branch.png) | ![Popup de configuração](docs/setup.png) |

<sub>O repositório do print da Branch é de demonstração.</sub>

## O que aparece no Dashboard

- **Uso das contas:** limite de 5 horas e semanal de cada pasta `~/.claude*`. Clicar no cartão abre uma aba naquela conta.
- **GitHub:** contribuições, dias trabalhados, dias seguidos e o calendário do último ano, com filtro de 7 dias, 30 dias ou 1 ano.
- **Pull requests:** os seus abertos, os que esperam seu review e os mergeados nos últimos 7 dias.
- **Repositórios:** os mexidos recentemente e a lista completa, com filtro por dono e busca.

## Requisitos

- Herdr (testado só no macOS)
- Para o Dashboard: `python3`, [`gh`](https://cli.github.com) com login feito e `claude` (Claude Code)
- Para o grafo da Branch: só o `git`

## Instalar

Clone ou baixe o ZIP (**Code → Download ZIP**, não precisa de conta) e rode o instalador. Ele guarda uma cópia (`.bak-DATA`) de qualquer mod que já exista com o mesmo nome.

**macOS e Linux**

```sh
cd herdr-dashboard
./install.sh                 # todos os mods
./install.sh branch setup    # só os que você escolher
```

**Windows (PowerShell)**

```powershell
cd herdr-dashboard
powershell -ExecutionPolicy Bypass -File .\install.ps1
.\install.ps1 -Mods branch,setup
```

Depois abra o Herdr e escolha o layout `branch`. O Windows ainda não foi testado por mim: a pasta de destino é `%USERPROFILE%\.config\herdr-app` (ou `HERDR_APP_HOME`).

Ou peça ao agente dentro do Herdr:

```
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/JefersonMarcioEspindola/herdr-dashboard
```

Para conferir um mod à mão: `herdr-app check ~/.config/herdr-app/mods/branch`.

Para abrir o Dashboard: `herdr-app do tab.new --mod herdr-dashboard --name Dashboard`.

O atalho `⌘⇧U` está em [`keys.json`](keys.json).

## O que ele acessa

- Consulta o GitHub pelo seu `gh`, só com o que essa conta já enxerga.
- Pergunta os limites ao próprio `claude`, sem enviar prompt. Esse pedido não é documentado e pode mudar.
- Guarda a última resposta do GitHub em `~/.cache/herdr-dashboard/github.json`, que inclui nomes de repositórios privados.

## Licença

[MIT](LICENSE)
