$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot)
try {
New-Item portable -ItemType Directory -Force|Out-Null
Copy-Item target/release/byazen-tauri.exe portable/ByAzen.exe
Copy-Item target/release/WebView2Loader.dll,LICENSE portable/
$zip='ByAzen-Tauri-3.0.0.zip'
Compress-Archive -Path portable/ByAzen.exe,portable/WebView2Loader.dll,portable/LICENSE -DestinationPath $zip -Force
$test=Join-Path $env:TEMP ('byazen-verify-'+[guid]::NewGuid())
Expand-Archive $zip $test
foreach($file in 'ByAzen.exe','WebView2Loader.dll','LICENSE'){
 if((Get-FileHash "$test/$file").Hash -ne (Get-FileHash "portable/$file").Hash){throw 'ZIP mismatch'}
}
Get-Item $zip|Select-Object Name,Length
} finally {Pop-Location}
