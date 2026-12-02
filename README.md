# Herdr Dashboard

Um mod do [Herdr](https://herdr.dev) que mostra em uma tela quanto você já usou do limite de cada conta do Claude Code e o que andou fazendo no GitHub.

<img width="1603" height="939" alt="image" src="https://github.com/user-attachments/assets/704de53c-860e-475d-93da-b25684c6e906" />

![Dashboard com uso das contas, dias trabalhados e pull requests](preview.png)

![Lista de repositórios com filtro por dono e busca](docs/repositorios.png)

<sub>As imagens usam dados de demonstração.</sub>

## O que aparece

- **Uso das contas:** limite de 5 horas e semanal de cada pasta `~/.claude*`. Clicar no cartão abre uma aba naquela conta.
- **GitHub:** contribuições, dias trabalhados, dias seguidos e o calendário do último ano, com filtro de 7 dias, 30 dias ou 1 ano.
- **Pull requests:** os seus abertos, os que esperam seu review e os mergeados nos últimos 7 dias.
- **Repositórios:** os mexidos recentemente e a lista completa, com filtro por dono e busca.

## Requisitos

- Herdr (testado só no macOS)
- `python3`
- [`gh`](https://cli.github.com) com login feito
- `claude` (Claude Code)

## Instalar

Peça ao agente dentro do Herdr:

```
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/JefersonMarcioEspindola/herdr-dashboard
```

Ou na mão:

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-dashboard
cp -R herdr-dashboard/mods/herdr-dashboard ~/.config/herdr-app/mods/
H=/Applications/Herdr.app/Contents/MacOS/Herdr
"$H" check ~/.config/herdr-app/mods/herdr-dashboard
"$H" do tab.new --mod herdr-dashboard --name Dashboard
```

O atalho `⌘⇧U` está em [`keys.json`](keys.json).

## O que ele acessa

- Consulta o GitHub pelo seu `gh`, só com o que essa conta já enxerga.
- Pergunta os limites ao próprio `claude`, sem enviar prompt. Esse pedido não é documentado e pode mudar.
- Guarda a última resposta do GitHub em `~/.cache/herdr-dashboard/github.json`, que inclui nomes de repositórios privados.

## Licença

[MIT](LICENSE)
