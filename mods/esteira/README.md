# Esteira

Painel lateral do repositório do Space ativo (aba **Esteira**, ao lado de Files e Changes).
Lê o GitHub com o `gh`. Só lê, nunca escreve.

| Bloco | O que mostra | Convenção |
|---|---|---|
| AGORA | issue em andamento + o que o agente do Space está fazendo | issue com a label `em-andamento` |
| FILA | demais issues abertas, da mais antiga para a mais nova | issue aberta, sem a label |
| ENTREGUE | PRs mergeados, com o GIF da feature | primeira imagem no corpo do PR |

## Issue (padrão)

```
## What
O que muda e por quê, em 2-3 linhas.

## Done when
- [ ] critério verificável 1
- [ ] critério verificável 2
```

## PR
Corpo com `![demo](url-do-gif)`. O painel baixa a imagem uma vez para `esteira-cache/`.
(O token do `gh` só é enviado para hosts do GitHub.)

## Notas
- Sem `gh` logado, repo sem remote ou Space em outra máquina: o painel diz o motivo.
- "Esteira: dados de exemplo" na paleta liga/desliga dados fictícios para ver o visual (os GIFs do exemplo são baixados de github.githubassets.com).
- Com Hide Names ligado, títulos viram nomes inventados e o texto da issue some.
- Atualiza a cada 30 s com a janela em foco, ao trocar de Space e no botão ↻.
