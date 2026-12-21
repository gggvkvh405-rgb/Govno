# ByAzen setup bootstrap: распаковывает embedded payload и запускает GUI-установщик.
# Аргументы: <app.zip> <electron.zip>  (передаётся лаунчером, script НЕ качает ничего сам)
param(
  [Parameter(Mandatory = $true)][string]$AppZip,
  [Parameter(Mandatory = $true)][string]$ElectronZip
)
$ErrorActionPreference = 'Stop'

function Fail([string]$m) {
  try {
    Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
    [System.Windows.Forms.MessageBox]::Show($m, 'ByAzen — ошибка', 'OK', 'Error') | Out-Null
  } catch { Write-Host $m }
  exit 1
}

try {
  if (-not (Test-Path -LiteralPath $AppZip))   { Fail "Не найден payload: $AppZip" }
  if (-not (Test-Path -LiteralPath $ElectronZip)) { Fail "Не найден архив Electron: $ElectronZip" }

  $staging = Join-Path (Split-Path -Parent $AppZip) 'app'
  if (Test-Path $staging) { Remove-Item -Recurse -Force $staging -ErrorAction SilentlyContinue }

  [void][Reflection.Assembly]::LoadWithPartialName('System.IO.Compression.FileSystem')
  $attempts = 0
  while ($true) {
    try { [IO.Compression.ZipFile]::ExtractToDirectory($AppZip, $staging); break }
    catch { if (++$attempts -ge 3) { throw }; Start-Sleep -Milliseconds 400 }
  }

  $installer = Join-Path $staging 'install.ps1'
  if (-not (Test-Path -LiteralPath $installer)) { Fail 'В payload нет install.ps1' }
  & $installer -ElectronZip $ElectronZip
  $code = $LASTEXITCODE
  Remove-Item -Recurse -Force $staging -ErrorAction SilentlyContinue
  exit $code
} catch {
  Fail $_.Exception.Message
}
