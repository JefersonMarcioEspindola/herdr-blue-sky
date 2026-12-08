# Instala o Herdr Blue Sky no Windows. Veja docs/INSTALAR.md.
#   .\install.ps1                                  # pergunta o perfil
#   .\install.ps1 -Perfil essencial                # sem GitHub/GitLab e sem Python
#   .\install.ps1 -Perfil completo                 # tudo
#   .\install.ps1 -Config meu.json                 # usa o seu template.config.json
#   .\install.ps1 -Overlay ..\minha-camada         # sua camada por cima (config, ícones, atalhos)
#   .\install.ps1 -Mods branch,setup               # só estes mods
# Se o PowerShell bloquear scripts:  powershell -ExecutionPolicy Bypass -File .\install.ps1
param([ValidateSet("essencial", "completo", "")][string]$Perfil = "", [string]$Config = "", [string]$Overlay = "",
      [string[]]$Mods = @(), [string]$Destino = "")
$ErrorActionPreference = "Stop"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Destino) { $Destino = if ($env:HERDR_APP_HOME) { $env:HERDR_APP_HOME } else { Join-Path $HOME ".config\herdr-app" } }
# Mods que precisam de CLI do provedor (gh/glab) ou de Python: ficam de fora do perfil essencial.
$soCompleto = @("blue-sky", "esteira", "agent-control", "factory-dashboard", "factory-history", "factory-home", "factory-sidebar", "hide-names", "worklog")

if ($Overlay) {
  $Overlay = (Resolve-Path $Overlay).Path
  if (-not $Config -and (Test-Path (Join-Path $Overlay "template.config.json"))) { $Config = Join-Path $Overlay "template.config.json" }
}
if (-not $Perfil -and $Mods.Count -eq 0) {
  Write-Host "Qual perfil?"
  Write-Host "  1) essencial - painéis, Changes e popup de configuração. Sem Python nem CLI de provedor."
  Write-Host "  2) completo  - tudo: Backlog, Worklog, Dashboard, contas do Claude. Precisa de Python 3 e gh/glab."
  $r = Read-Host "Escolha [1]"
  $Perfil = if ($r -eq "2") { "completo" } else { "essencial" }
}
$todos = Get-ChildItem (Join-Path $aqui "mods") -Directory | ForEach-Object { $_.Name }
if ($Mods.Count -gt 0) {
  foreach ($m in $Mods) { if ($todos -notcontains $m) { throw "Mod desconhecido: $m" } }
} else {
  $Mods = $todos | Where-Object { $Perfil -eq "completo" -or $soCompleto -notcontains $_ }
}

$cfgDest = Join-Path $Destino "template.config.json"
$bak = Join-Path $Destino ("backups\" + (Get-Date -Format yyyyMMdd-HHmmss))
New-Item -ItemType Directory -Force (Join-Path $Destino "mods"), (Join-Path $Destino "layouts"), (Join-Path $Destino "themes") | Out-Null

# 1) configuração: a sua, a existente ou o exemplo
if ($Config) { Copy-Item $Config $cfgDest -Force }
elseif (-not (Test-Path $cfgDest)) { Copy-Item (Join-Path $aqui "template.config.example.json") $cfgDest }
$cfgText = Get-Content $cfgDest -Raw

# 2) mods (o que já existia vai para backups\)
foreach ($m in $Mods) {
  $alvo = Join-Path $Destino "mods\$m"
  if (Test-Path $alvo) { New-Item -ItemType Directory -Force (Join-Path $bak "mods") | Out-Null; Move-Item $alvo (Join-Path $bak "mods\$m") }
  Copy-Item (Join-Path $aqui "mods\$m") $alvo -Recurse
  $cfgJs = Join-Path $alvo "config.js"
  if (Test-Path $cfgJs) { Set-Content -Path $cfgJs -Value ("export default " + $cfgText.Trim() + ";") -Encoding UTF8 }
}
foreach ($d in "layouts", "themes", "icons") {
  $src = Join-Path $aqui $d
  if (Test-Path $src) { New-Item -ItemType Directory -Force (Join-Path $Destino $d) | Out-Null; Copy-Item (Join-Path $src "*") (Join-Path $Destino $d) -Recurse -Force }
}

# 3) sua camada por cima (opcional)
if ($Overlay) {
  foreach ($d in "space-icons", "themes", "layouts", "icons") {
    $src = Join-Path $Overlay $d
    if (Test-Path $src) { New-Item -ItemType Directory -Force (Join-Path $Destino $d) | Out-Null; Copy-Item (Join-Path $src "*") (Join-Path $Destino $d) -Recurse -Force }
  }
  foreach ($f in "keys.json", "settings.json", "AGENTS.local.md", "esteira-guia.md") {
    $src = Join-Path $Overlay $f
    if (Test-Path $src) { Copy-Item $src (Join-Path $Destino $f) -Force }
  }
}
if (-not (Test-Path (Join-Path $Destino "keys.json"))) { Copy-Item (Join-Path $aqui "keys.json") (Join-Path $Destino "keys.json") }
if (-not (Test-Path (Join-Path $Destino "esteira-guia.md"))) { Copy-Item (Join-Path $aqui "esteira-guia.md") (Join-Path $Destino "esteira-guia.md") }

Write-Host "Instalado em ${Destino}: $($Mods.Count) mods."
if (Test-Path $bak) { Write-Host "O que havia antes ficou em $bak" }
if ($Perfil -eq "completo") {
  foreach ($c in "git", "python") { if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { Write-Warning "Não achei '$c' no PATH." } }
}
Write-Host "Abra o Herdr e escolha o layout: blue-sky (perfil completo) ou main (essencial). Para mudar a configuração: edite $cfgDest e rode este instalador de novo."
