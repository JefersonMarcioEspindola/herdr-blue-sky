# Contribuir

Obrigado por querer mexer. O caminho curto:

1. Faça o fork e clone.
2. Mude o que quiser em `mods/` ou `layouts/`. Se for um arquivo que existe em várias cópias (`provider.js`, `accounts.js`, `alias.js`, `models.js`), edite a oficial e rode `./scripts/sync-shared.sh`.
3. Rode `./scripts/verificar.sh`. Ele roda o `herdr-app check` em cada mod, compara as cópias, confere a documentação e procura dado pessoal no código.
4. Abra o PR dizendo o que mudou e como você testou (sistema, provedor).

## O que mais ajuda

- **Testar GitLab e Bitbucket** com uma conta real e contar o que veio diferente (ou mandar o conserto em `mods/esteira/provider.js`).
- **Rodar o instalador no Windows** (`install.ps1`) e relatar o que falhou.
- **Um adaptador novo** (Gitea, Azure DevOps, Forgejo): veja [docs/PROVEDORES.md](docs/PROVEDORES.md).
- **Tirar `sh` e `python3` dos mods do perfil `completo`**, para rodarem no Windows.

## Publicar uma versão

1. Escolha o número: correção (`1.0.1`), novidade sem quebrar nada (`1.1.0`) ou mudança que exige ação de quem usa (`2.0.0`).
2. Atualize `VERSION`, `mods/blue-sky/version.js` e acrescente a seção no `CHANGELOG.md`.
3. Rode `./scripts/verificar.sh`, que confere se os três concordam.
4. Faça o commit, crie a tag `vX.Y.Z` e a release no GitHub com o texto do CHANGELOG.

## Regras do repositório

- Nada de nome de pessoa, cliente ou conta dentro do código: vai para `template.config.json`.
- Prints e exemplos só com dados de demonstração (o modo `hide-names` ajuda: ⌘⇧P → "Hide Names").
- Um mod só importa da própria pasta.
