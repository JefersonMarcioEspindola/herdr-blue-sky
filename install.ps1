# Instala os mods deste repositório no Herdr (Windows).
#   .\install.ps1                          # instala todos
#   .\install.ps1 -Mods branch,setup       # só os que você escolher
# Se o PowerShell bloquear scripts:  powershell -ExecutionPolicy Bypass -File .\install.ps1
param([string[]]$Mods = @(), [string]$Destino = "")
$ErrorActionPreference = "Stop"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Destino) { $Destino = if ($env:HERDR_APP_HOME) { $env:HERDR_APP_HOME } else { Join-Path $HOME ".config\herdr-app" } }
$todos = @("herdr-dashboard", "branch", "setup", "esteira")
if ($Mods.Count -eq 0) { $Mods = $todos }
foreach ($m in $Mods) { if (-not (Test-Path (Join-Path $aqui "mods\$m"))) { throw "Mod desconhecido: $m (use: $($todos -join ', '))" } }

New-Item -ItemType Directory -Force (Join-Path $Destino "mods"), (Join-Path $Destino "layouts") | Out-Null
foreach ($m in $Mods) {
  $alvo = Join-Path $Destino "mods\$m"
  if (Test-Path $alvo) { Move-Item $alvo "$alvo.bak-$(Get-Date -Format yyyyMMdd-HHmmss)" }
  Copy-Item (Join-Path $aqui "mods\$m") $alvo -Recurse
  Write-Host "instalado: $m"
}
$layout = Join-Path $Destino "layouts\branch.json"
if (-not (Test-Path $layout)) { Copy-Item (Join-Path $aqui "layouts\branch.json") $layout }

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { Write-Warning "Sem 'gh', o cartão do PR, a Esteira e o Dashboard ficam de fora (o grafo da Branch funciona sem)." }
if (($Mods -contains "herdr-dashboard") -and -not (Get-Command python -ErrorAction SilentlyContinue)) { Write-Warning "O Dashboard precisa de Python." }
Write-Host "`nPronto em $Destino. Abra o Herdr e escolha o layout 'branch'."
