$env:BYAZEN_QA='1'
$d="$env:TEMP/byazen-test"
New-Item $d -ItemType Directory -Force|Out-Null
$env:WEBVIEW2_USER_DATA_FOLDER="$d/web"
if(!(Test-Path "$d/settings.json")){'{"guest":true,"onboardingDone":true,"winterMode":"auto","autoCheckUpdates":false}'|Set-Content "$d/settings.json" -Encoding ascii}
$p=Start-Process "$PWD/target/release/byazen-tauri.exe" -WindowStyle Hidden -PassThru
if(!$p.WaitForExit(80000)){[void]$p.CloseMainWindow()}
Get-Content "$d/qa.json"
"Exit $($p.ExitCode)"
