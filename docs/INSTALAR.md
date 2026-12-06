# Instalar

## O que você precisa

- O [Herdr](https://herdr.dev) instalado.
- Para o perfil `completo`: Python 3 e a CLI do seu provedor (veja [PROVEDORES](PROVEDORES.md)).
- Git, para o grafo da aba Branch.

## macOS e Linux

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-dashboard
cd herdr-dashboard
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

1. Abra o Herdr e escolha o layout: `essencial` (painéis + Branch), `esteira` (essencial + Esteira) ou `factory` (o completo, com Home, Dashboard, Histórico e contas).
2. No primeiro uso aparece o popup de configuração. Para reabrir: `⌘⇧P` → "Configurar Herdr".
3. Para mudar contas, ícones ou provedor: edite `~/.config/herdr-app/template.config.json` e rode o instalador de novo.

## Atualizar

Baixe a versão nova (ou `git pull`) e rode o instalador outra vez. Os mods que já existiam vão para `~/.config/herdr-app/backups/DATA/`; o seu `template.config.json` e o `keys.json` não são sobrescritos.

## Desinstalar

Apague as pastas em `~/.config/herdr-app/mods/` que vieram daqui, ou restaure uma de `backups/`.

## Se algo não abrir

```sh
herdr-app check ~/.config/herdr-app/mods/NOME    # diz o que está errado em um mod
herdr-app status                                 # erros da janela aberta
```
