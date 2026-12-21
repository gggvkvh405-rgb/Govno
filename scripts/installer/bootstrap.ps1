# Stage-0 bootstrap: runs from -EncodedCommand, extracts the payload embedded
# in the setup exe tail, then launches the real installer (install.ps1).
$ErrorActionPreference = 'Stop'
$exe = $env:BYAZEN_EXE
if (-not $exe -or -not [IO.File]::Exists($exe)) { exit 2 }
$fi = New-Object IO.FileInfo($exe)
$fs = [IO.File]::Open($fi.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
try {
  $tail = New-Object byte[] 16
  [void]$fs.Seek(-16, [IO.SeekOrigin]::End)
  if ($fs.Read($tail, 0, 16) -ne 16) { exit 3 }
  $magic = [Text.Encoding]::ASCII.GetString($tail, 8, 8)
  if ($magic -ne 'BYAZPAYL') { exit 4 }
  $size = [BitConverter]::ToUInt64($tail, 0)
  $stage = Join-Path ([IO.Path]::GetTempPath()) ('byazen-' + [Guid]::NewGuid().ToString('N'))
  [void][IO.Directory]::CreateDirectory($stage)
  [void]$fs.Seek($fi.Length - 16 - $size, [IO.SeekOrigin]::Begin)
  $out = [IO.File]::Create((Join-Path $stage 'p.zip'))
  $buf = New-Object byte[] 65536
  $left = [long]$size
  while ($left -gt 0) {
    $want = [Math]::Min(65536, $left)
    $r = $fs.Read($buf, 0, $want)
    if ($r -le 0) { break }
    $out.Write($buf, 0, $r)
    $left -= $r
  }
  $out.Close()
}
finally { $fs.Close() }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipPath = Join-Path $stage 'p.zip'
[IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $stage)
Remove-Item $zipPath -Force
& (Join-Path $stage 'install.ps1') -Exe $fi.FullName -Stage $stage
