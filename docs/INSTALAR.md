# Instalar

## O que você precisa

- O [Herdr](https://herdr.dev) instalado.
- Para o perfil `completo`: Python 3 e a CLI do seu provedor (veja [PROVEDORES](PROVEDORES.md)).
- Git, para o Changes e o grafo da aba Branch.

## macOS e Linux

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
cd herdr-blue-sky
./install.sh
```

Sem `git`, baixe o ZIP em **Code → Download ZIP**, descompacte e rode `./install.sh` dentro da pasta.

## Windows

No PowerShell, dentro da pasta baixada:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

A pasta de destino é `%USERPROFILE%\.config\herdr-app`. Use `-Perfil essencial`: vários mods do `completo` chamam `sh` e `python3`. O instalador do Windows foi escrito mas ainda não foi executado em uma máquina Windows; se algo falhar, abra uma issue com a mensagem.

## Opções

| Opção (`install.sh`) | `install.ps1` | O que faz |
| --- | --- | --- |
| `--perfil essencial` | `-Perfil essencial` | Sem Python e sem CLI de provedor |
| `--perfil completo` | `-Perfil completo` | Todos os mods |
| `--config meu.json` | `-Config meu.json` | Usa o seu `template.config.json` |
| `--overlay ../camada` | `-Overlay ..\camada` | Aplica a sua camada por cima (veja [FORK](FORK.md)) |
| `branch setup` | `-Mods branch,setup` | Só estes mods |
| | `-Destino C:\pasta` | Outra pasta (o padrão é `~/.config/herdr-app`, ou `HERDR_APP_HOME`) |

## Depois de instalar

1. Abra o Herdr e escolha o layout: `blue-sky` (perfil completo: Home, Dashboard, Histórico, Changes, Branch, Backlog e Worklog) ou `main` (perfil essencial).
2. No primeiro uso abre o assistente de boas-vindas. Para reabrir: `⌘⇧P` → "Configurar Herdr", ou Home → Configurações → Assistente inicial.
3. Para mudar contas, provedor ou o modelo do resumo: na Home, botão **Configurações**. Vale sem reinstalar.
4. Ícones dos workspaces (e tudo, no perfil `essencial`): edite `~/.config/herdr-app/template.config.json` e rode o instalador de novo.

## Atualizar

Baixe a versão nova (ou `git pull`) e rode o instalador outra vez. Os mods que já existiam vão para `~/.config/herdr-app/backups/DATA/`; o seu `template.config.json` e o `keys.json` não são sobrescritos.

## Desinstalar

Apague as pastas em `~/.config/herdr-app/mods/` que vieram daqui, ou restaure uma de `backups/`.

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| O layout não aparece | Reinicie o Herdr, ou `herdr-app do layout.switch --name main` |
| O assistente inicial aparece toda vez | Chegue até **Concluir** (ou clique em "Agora não" / "Pular configuração"); isso grava `setup.done` |
| "O gh não está logado" no Backlog ou na Branch | `gh auth login` (GitLab: `glab auth login`) |
| Não quero GitHub nenhum | `"provider": "none"` em `template.config.json` e rode o instalador de novo |
| Editei o arquivo à mão e nada mudou | Rode o instalador de novo: é ele que escreve a configuração em cada mod |
| A foto ou o ícone do workspace não aparece | O nome em `spaceIcons` é o do workspace em minúsculas, e o arquivo fica em `space-icons/` |
| Um mod do `completo` falha no Windows | Use o perfil `essencial` (ou WSL): ele chama `sh` e `python3` |

## Se algo não abrir

```sh
herdr-app check ~/.config/herdr-app/mods/NOME    # diz o que está errado em um mod
herdr-app status                                 # erros da janela aberta
```
