# Dashboard (mod factory-dashboard)

Uma tela com quanto você já usou do limite de cada conta do Claude Code, para onde foram os tokens e o que andou fazendo no seu provedor (GitHub, GitLab ou Bitbucket).

![Dashboard com uso das contas, dias trabalhados e pull requests](dashboard.png)

<sub>As imagens usam dados de demonstração.</sub>

## O que aparece no Dashboard

- **Uso das contas:** limite de 5 horas e semanal de cada pasta `~/.claude*`. Clicar no cartão abre uma aba naquela conta.
- **Vai durar a semana?** Cada cartão diz, no ritmo de agora, quanto você terá gasto quando o limite renovar, ou quando ele acaba. A linha na barra da semana é o ritmo parelho: onde a barra estaria se o uso fosse igual todos os dias. A faixa ao lado do texto fica verde, âmbar a partir de 85% e vermelha quando o limite acaba antes de renovar.
- **Onde foi o uso:** o total de tokens (entrada, saída e cache) em 7, 30 ou 90 dias, comparado com o período anterior, o gasto de cada dia e quem gastou: os projetos e os modelos, somando todas as contas. Com os nomes ocultos, os projetos viram "Projeto 1", "Projeto 2"…
- **Provedor:** contribuições, dias trabalhados, dias seguidos e o calendário do último ano, com filtro de 7 dias, 30 dias ou 1 ano.
- **Pull requests:** os seus abertos, os que esperam seu review e os mergeados nos últimos 7 dias.
- **Repositórios:** os mexidos recentemente e a lista completa, com filtro por dono e busca.

## Requisitos

- `python3` e `claude` (Claude Code)
- A CLI do seu provedor com login feito: [`gh`](https://cli.github.com) (GitHub), `glab` (GitLab) ou um app password (Bitbucket). O que cada um mostra está em [PROVEDORES.md](PROVEDORES.md#o-dashboard-em-cada-provedor).
- GitLab e Bitbucket ainda não foram testados com conta real.

Para abrir: botão **Dashboard** na barra lateral do layout `blue-sky`.

## O que ele acessa

- Consulta o seu provedor (pelo `gh`, pelo `glab` ou pela API do Bitbucket), só com o que essa conta já enxerga.
- Pergunta os limites ao próprio `claude`, sem enviar prompt. Esse pedido não é documentado e pode mudar.
- Lê as conversas em `<conta>/projects/**/*.jsonl` só para somar tokens por dia, projeto e modelo (`usage.py`). O texto não é guardado nem impresso. O resumo de cada arquivo fica em `data/dashboard-usage.json`, na pasta do Herdr, com nomes de projeto e números. A primeira leitura leva alguns segundos; as seguintes só refazem o que mudou. O Claude apaga conversas com mais de 30 dias, mas o resumo delas fica por até 95 dias. Tokens são a unidade: não há valor em dólar.
- Guarda a última resposta em `~/.cache/herdr-dashboard/<provedor>.json`, que inclui nomes de repositórios privados.

