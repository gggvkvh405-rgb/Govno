param([switch]$Release)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 $env:CARGO_TARGET_DIR="$env:TEMP/byazen-target15"
 if(!(Test-Path target)){New-Item -ItemType Directory target|Out-Null}
 foreach($entry in @{'byazen-target15'='target';'byazen-gnu15'='tools/mingw64'}.GetEnumerator()){
   $junction=Join-Path $env:TEMP $entry.Key
   if(!(Test-Path $junction)){New-Item -ItemType Junction -Path $junction -Target (Resolve-Path $entry.Value).Path|Out-Null}
   if((Get-Item $junction).Target -ne (Resolve-Path $entry.Value).Path){throw 'Build path in use'}
 }
 $env:PATH="$env:TEMP/byazen-gnu15/bin;$(rustc --print sysroot)/lib/rustlib/x86_64-pc-windows-gnu/bin;$env:PATH"
 cargo test --release --locked
 if($LASTEXITCODE){throw 'Tests failed'}
 if($Release){cargo build --release --locked}else{cargo build --locked}
 if($LASTEXITCODE){throw 'Build failed'}
} finally {Pop-Location}
