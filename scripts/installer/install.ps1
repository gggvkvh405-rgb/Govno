param(
  [Parameter(Mandatory = $true)][string]$Exe,
  [Parameter(Mandatory = $true)][string]$Stage
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

$form = New-Object System.Windows.Forms.Form
$form.Text = 'ByAzen - Установка'
$form.Size = New-Object System.Drawing.Size(470, 210)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedSingle'
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.AutoScaleMode = 'None'

$iconPath = Join-Path $Stage 'ByAzen.ico'
if ([IO.File]::Exists($iconPath)) {
  try { $form.Icon = New-Object System.Drawing.Icon($iconPath) } catch {}
}

$label = New-Object System.Windows.Forms.Label
$label.Location = New-Object System.Drawing.Point(16, 16)
$label.Size = New-Object System.Drawing.Size(425, 44)
$label.Text = 'Подготовка...'
$form.Controls.Add($label)

$bar = New-Object System.Windows.Forms.ProgressBar
$bar.Location = New-Object System.Drawing.Point(16, 68)
$bar.Size = New-Object System.Drawing.Size(425, 26)
$bar.Style = 'Continuous'
$bar.Minimum = 0
$bar.Maximum = 100
$form.Controls.Add($bar)

$btn = New-Object System.Windows.Forms.Button
$btn.Location = New-Object System.Drawing.Point(16, 106)
$btn.Size = New-Object System.Drawing.Size(425, 34)
$btn.Text = 'Закрыть'
$btn.Visible = $false
$form.Controls.Add($btn)

$note = New-Object System.Windows.Forms.Label
$note.Location = New-Object System.Drawing.Point(16, 150)
$note.Size = New-Object System.Drawing.Size(425, 34)
$note.ForeColor = [System.Drawing.Color]::Gray
$note.Text = 'Папка установки: %LOCALAPPDATA%\Programs\ByAzen'
$form.Controls.Add($note)

function Set-Status([string]$t, [int]$p) {
  $label.Text = $t
  if ($p -gt $bar.Value) { $bar.Value = $p }
  [System.Windows.Forms.Application]::DoEvents()
}

$script:closed = $false
$btn.Add_Click({ $script:closed = $true; $form.Close() })

$form.Add_Shown({
    try {
      [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
      $target = Join-Path $env:LOCALAPPDATA 'Programs\ByAzen'
      [void][IO.Directory]::CreateDirectory($target)

      # 1. Download Electron runtime (the user's machine has unrestricted internet)
      Set-Status "Скачивание движка ByAzen (130 МБ, может занять несколько минут)..." 4
      $zip = Join-Path $env:TEMP ('byazen-electron-' + [Guid]::NewGuid().ToString('N') + '.zip')
      $uri = '__ELECTRON_URL__'
      $wc = New-Object System.Net.WebClient
      $script:done = $false
      $script:err = $null
      $wc.add_DownloadProgressChanged({
          param($src, $ev)
          $p = 4 + [int]($ev.ProgressPercentage * 0.66)
          if ($p -gt 70) { $p = 70 }
          if ($p -gt $bar.Value) { $bar.Value = $p; [System.Windows.Forms.Application]::DoEvents() }
        })
      $wc.add_DownloadFileCompleted({
          param($src, $ev)
          if ($ev.Error) { $script:err = $ev.Error }
          $script:done = $true
        })
      $wc.DownloadFileAsync([Uri]$uri, $zip)
      while (-not $script:done) {
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 40
      }
      if ($script:err) { throw $script:err }

      # 2. Extract Electron (via temp dir: ZipFile refuses to overwrite on re-install)
      Set-Status 'Распаковка движка...' 73
      [System.Windows.Forms.Application]::DoEvents()
      $elWork = Join-Path $env:TEMP ('byazen-el-' + [Guid]::NewGuid().ToString('N'))
      [IO.Compression.ZipFile]::ExtractToDirectory($zip, $elWork)
      Remove-Item $zip -Force -ErrorAction SilentlyContinue
      Copy-Item (Join-Path $elWork '*') $target -Recurse -Force
      Remove-Item $elWork -Recurse -Force -ErrorAction SilentlyContinue
      $defaultAsar = Join-Path $target 'resources\default_app.asar'
      if ([IO.File]::Exists($defaultAsar)) { Remove-Item $defaultAsar -Force }

      # 3. Install application files
      Set-Status 'Установка файлов приложения...' 86
      [System.Windows.Forms.Application]::DoEvents()
      $appSrc = Join-Path $Stage 'app'
      $appDst = Join-Path $target 'resources\app'
      if ([IO.Directory]::Exists($appDst)) { [IO.Directory]::Delete($appDst, $true) }
      Copy-Item $appSrc $appDst -Recurse -Force
      Copy-Item (Join-Path $Stage 'ByAzen.ico') (Join-Path $target 'ByAzen.ico') -Force

      # 4. Rename the launcher
      Set-Status 'Финализация...' 93
      $my = Join-Path $target 'ByAzen.exe'
      if ([IO.File]::Exists($my)) { Remove-Item $my -Force }
      Rename-Item (Join-Path $target 'electron.exe') 'ByAzen.exe'

      # 5. Shortcuts
      $ws = New-Object -ComObject WScript.Shell
      $sm = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\ByAzen.lnk'
      $sc = $ws.CreateShortcut($sm)
      $sc.TargetPath = $my
      $sc.WorkingDirectory = $target
      $sc.IconLocation = (Join-Path $target 'ByAzen.ico')
      $sc.Save()
      $dk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'ByAzen.lnk'
      $sc2 = $ws.CreateShortcut($dk)
      $sc2.TargetPath = $my
      $sc2.WorkingDirectory = $target
      $sc2.IconLocation = (Join-Path $target 'ByAzen.ico')
      $sc2.Save()

      # 6. Launch
      Set-Status 'Запуск ByAzen...' 100
      Start-Process -FilePath $my -WorkingDirectory $target
      $label.ForeColor = [System.Drawing.Color]::ForestGreen
      $label.Text = 'Готово! ByAzen установлен и запущен.'
      $btn.Visible = $true
      $tm = New-Object System.Windows.Forms.Timer
      $tm.Interval = 2000
      $tm.Add_Tick({ $tm.Stop(); $form.Close() })
      $tm.Start()
    }
    catch {
      $label.ForeColor = [System.Drawing.Color]::Firebrick
      $label.Text = 'Ошибка установки: ' + $_.Exception.Message
      $bar.Value = 0
      $btn.Visible = $true
    }
  })

[void]$form.ShowDialog()
