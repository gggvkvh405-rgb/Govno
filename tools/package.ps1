$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot)
try {
New-Item portable -ItemType Directory -Force|Out-Null
Copy-Item target/release/byazen-tauri.exe portable/ByAzen.exe
# WebView2Loader.dll is not always copied to target/release root (depends on the
# toolchain/host), so locate it in the build tree or the cargo registry cache.
if(!(Test-Path target/release/WebView2Loader.dll)){
 $dll=$null
 $searchRoots=@('target',"$env:CARGO_HOME\registry\src","$env:USERPROFILE\.cargo\registry\src")|Where-Object{$_ -and (Test-Path $_)}
 foreach($root in $searchRoots){
   $dll=Get-ChildItem -Recurse -File -Filter WebView2Loader.dll $root -ErrorAction SilentlyContinue|Select-Object -First 1
   if($dll){break}
 }
 if(!$dll){throw 'WebView2Loader.dll not found under target/ or the cargo registry; cannot package portable build'}
 Copy-Item $dll.FullName target/release/WebView2Loader.dll
}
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
