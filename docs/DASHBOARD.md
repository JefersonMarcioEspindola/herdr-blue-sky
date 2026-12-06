# Mod herdr-dashboard

Uma tela com quanto você já usou do limite de cada conta do Claude Code e o que andou fazendo no GitHub.

![Dashboard com uso das contas, dias trabalhados e pull requests](../preview.png)

![Lista de repositórios com filtro por dono e busca](repositorios.png)

<sub>As imagens usam dados de demonstração.</sub>

## O que aparece no Dashboard

- **Uso das contas:** limite de 5 horas e semanal de cada pasta `~/.claude*`. Clicar no cartão abre uma aba naquela conta.
- **GitHub:** contribuições, dias trabalhados, dias seguidos e o calendário do último ano, com filtro de 7 dias, 30 dias ou 1 ano.
- **Pull requests:** os seus abertos, os que esperam seu review e os mergeados nos últimos 7 dias.
- **Repositórios:** os mexidos recentemente e a lista completa, com filtro por dono e busca.

## Requisitos

- `python3`, [`gh`](https://cli.github.com) com login feito e `claude` (Claude Code)
- Só funciona com **GitHub**: o calendário de contribuições e a lista de repositórios usam a API do GitHub. Para outro provedor, veja [PROVEDORES.md](PROVEDORES.md).

Para abrir: `herdr-app do tab.new --mod herdr-dashboard --name Dashboard` (atalho `⌘⇧U`, em [`keys.json`](../keys.json)).

## O que ele acessa

- Consulta o GitHub pelo seu `gh`, só com o que essa conta já enxerga.
- Pergunta os limites ao próprio `claude`, sem enviar prompt. Esse pedido não é documentado e pode mudar.
- Guarda a última resposta do GitHub em `~/.cache/herdr-dashboard/github.json`, que inclui nomes de repositórios privados.

