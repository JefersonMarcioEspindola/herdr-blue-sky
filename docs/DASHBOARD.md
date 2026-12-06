# Mod herdr-dashboard

Uma tela com quanto você já usou do limite de cada conta do Claude Code e o que andou fazendo no seu provedor (GitHub, GitLab ou Bitbucket).

![Dashboard com uso das contas, dias trabalhados e pull requests](../preview.png)

![Lista de repositórios com filtro por dono e busca](repositorios.png)

<sub>As imagens usam dados de demonstração.</sub>

## O que aparece no Dashboard

- **Uso das contas:** limite de 5 horas e semanal de cada pasta `~/.claude*`. Clicar no cartão abre uma aba naquela conta.
- **Provedor:** contribuições, dias trabalhados, dias seguidos e o calendário do último ano, com filtro de 7 dias, 30 dias ou 1 ano.
- **Pull requests:** os seus abertos, os que esperam seu review e os mergeados nos últimos 7 dias.
- **Repositórios:** os mexidos recentemente e a lista completa, com filtro por dono e busca.

## Requisitos

- `python3` e `claude` (Claude Code)
- A CLI do seu provedor com login feito: [`gh`](https://cli.github.com) (GitHub), `glab` (GitLab) ou um app password (Bitbucket). O que cada um mostra está em [PROVEDORES.md](PROVEDORES.md#o-dashboard-em-cada-provedor).
- GitLab e Bitbucket ainda não foram testados com conta real.

Para abrir: `herdr-app do tab.new --mod herdr-dashboard --name Dashboard` (atalho `⌘⇧U`, em [`keys.json`](../keys.json)).

## O que ele acessa

- Consulta o seu provedor (pelo `gh`, pelo `glab` ou pela API do Bitbucket), só com o que essa conta já enxerga.
- Pergunta os limites ao próprio `claude`, sem enviar prompt. Esse pedido não é documentado e pode mudar.
- Guarda a última resposta em `~/.cache/herdr-dashboard/<provedor>.json`, que inclui nomes de repositórios privados.

