$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$manifest = Get-Content "$PSScriptRoot/manifest.json" -Raw | ConvertFrom-Json
$ids = @($env:PRODUCT_IDS.Split(','))
$failures = [System.Collections.Generic.List[string]]::new()
function Get-PinnedAsset($p,$asset,$file) {
  $prefix = "https://github.com/$($p.repo)/releases/download/"
  if (!$asset.url.StartsWith($prefix) -or $asset.digest -notmatch '^sha256:[0-9a-f]{64}$') { throw 'Unexpected asset metadata' }
  & curl.exe --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 20 --max-time 240 --output $file $asset.url
  if ($LASTEXITCODE -ne 0) { throw 'Public download failed' }
  if ((Get-Item $file).Length -ne $asset.size) { throw 'Size mismatch' }
  $actual = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
  if ("sha256:$actual" -ne $asset.digest) { throw 'SHA-256 mismatch' }
  $sig = Get-AuthenticodeSignature $file
  Write-Host "$($p.id): $($asset.name) hash/size matched; Authenticode=$($sig.Status)"
  if ($sig.Status -notin @('Valid','NotSigned')) { throw "Unexpected signature status: $($sig.Status)" }
  if (!(Get-Command Get-MpComputerStatus -ErrorAction SilentlyContinue)) { Write-Host 'Defender unavailable; no scan claim'; return $false }
  $mp = Get-MpComputerStatus -ErrorAction SilentlyContinue
  if (!$mp -or !$mp.AntivirusEnabled) { Write-Host 'Defender unavailable or not enabled; no scan claim'; return $false }
  Start-MpScan -ScanType CustomScan -ScanPath $file
  $hits = @(Get-MpThreatDetection -ErrorAction SilentlyContinue | Where-Object {
    @($_.Resources | Where-Object { $_ -like "*$file*" }).Count -gt 0
  })
  if ($hits.Count -or !(Test-Path $file)) { throw 'Recorded detection or missing file after Defender scan' }
  Write-Host 'Defender custom scan completed; no matching recorded detections'
  return $true
}
function Find-Installed($p) {
  $keys = @("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)",
            "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)",
            "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)")
  foreach ($k in $keys) { if (Test-Path $k) { return Get-ItemProperty $k } }
  return $null
}
function Invoke-Installer($file) {
  $proc = Start-Process -FilePath $file -ArgumentList '/S' -PassThru
  if (!$proc.WaitForExit(180000)) { throw 'Installer operation timed out' }
  if ($proc.ExitCode -notin @(0,3010)) { throw "Installer exit code $($proc.ExitCode)" }
}
function Assert-Installed($p,$version,$isCurrent) {
  $reg = Find-Installed $p
  if (!$reg -or $reg.DisplayVersion -ne $version) { throw "Expected installed version $version" }
  if ($isCurrent -and $reg.Publisher -notin @('pakersoft.com','PakerSoft')) { throw 'Current installer publisher is not PakerSoft' }
  if (!$isCurrent -and $reg.Publisher -notin @('pakersoft.com','PakerSoft')) { Write-Host 'Pinned prior version has legacy publisher; current branding remains mandatory' }
  $location = [IO.Path]::GetFullPath($reg.InstallLocation)
  $allowed = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, (Join-Path $env:LOCALAPPDATA 'Programs')) | Where-Object { $_ }
  if (!($allowed | Where-Object { $location.StartsWith($_ + '\', [StringComparison]::OrdinalIgnoreCase) })) { throw 'Unexpected install location' }
  $exe = Join-Path $location $p.exe
  if (!(Test-Path $exe -PathType Leaf)) { throw 'Expected installed executable missing' }
  Write-Host "Verified installed version $version"
  return $reg
}
function Stop-App($location) {
  Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and $_.Path.StartsWith($location + '\', [StringComparison]::OrdinalIgnoreCase)
  } | Stop-Process -Force -ErrorAction SilentlyContinue
}
foreach ($id in $ids) {
  $p = @($manifest.products | Where-Object id -eq $id)[0]
  $dir = Join-Path $env:RUNNER_TEMP "pakersoft-portfolio-$id"
  try {
    if (!$p.win) { throw 'No pinned current asset' }
    # Only disposable hosted Windows VMs; never perform actual hardware or media operations.
    if ($id -eq 'hardcheck') {
      # Refuse the installer fallback which would download WebView2 and invoke PowerShell with Bypass.
      $wv = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
      $wu = 'HKCU:\Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
      $version = $null
      foreach ($k in @($wv,$wu)) { if (Test-Path $k) { $version=(Get-ItemProperty $k -Name pv -ErrorAction Stop).pv; if ($version -and $version -ne '0.0.0.0') { break } } }
      if (!$version -or $version -eq '0.0.0.0') { throw 'Existing WebView2 runtime is required; refuse fallback install' }
      Write-Host 'Existing WebView2 runtime verified; no runtime installation requested'
    }
    if ($id -eq 'audio-discs') {
      $optical = @(Get-CimInstance Win32_CDROMDrive -ErrorAction Stop)
      $removable = @(Get-Disk -ErrorAction Stop | Where-Object { "$($_.BusType)" -in @('USB','SD','MMC') })
      if ($optical.Count -or $removable.Count) { throw 'Optical/removable device detected; refuse startup/media operations' }
      & node -e "if(typeof WebSocket!=='function')process.exit(1)"
      if ($LASTEXITCODE -ne 0) { throw 'Node WebSocket support unavailable' }
      Write-Host 'No optical or USB/SD/MMC disk observed; only synthetic local WAV/FLAC files permitted'
    }
    New-Item -ItemType Directory -Force $dir | Out-Null
    $new = Join-Path $dir 'current.exe'
    $scan = Get-PinnedAsset $p $p.win $new
    if ($env:INSTALL_TEST -eq 'true') {
      if (!$p.run_install -or !$p.old_win -or $ids.Count -ne 1) { throw 'Installer execution not authorized for this product/job' }
      if (!$scan) { throw 'Current file scan unavailable; do not execute' }
      $old = Join-Path $dir 'previous.exe'
      if (!(Get-PinnedAsset $p $p.old_win $old)) { throw 'Previous file scan unavailable; do not execute' }
      if (Find-Installed $p) { throw 'Runner already contains the target app' }
      Invoke-Installer $old
      $previous = Assert-Installed $p $p.old_tag $false
      Stop-App $previous.InstallLocation
      Invoke-Installer $new
      $installed = Assert-Installed $p $p.tag $true
      $path = [IO.Path]::GetFullPath($installed.InstallLocation)
      $exe = Join-Path $path $p.exe
      # No physical hardware test, no destructive or device-control operation.
      if ($id -notin @('hardcheck','audio-discs')) { throw 'Startup not authorized' }
      $profile = Join-Path $dir 'empty-app-profile'
      if (Test-Path $profile) { throw 'Profile must be fresh' }
      New-Item -ItemType Directory $profile | Out-Null
      $fw = @(Get-NetFirewallProfile -PolicyStore ActiveStore)
      if (!$fw.Count -or @($fw | Where-Object { !$_.Enabled }).Count) { throw 'Firewall not enabled; do not launch' }
      $ruleNames = @()
      try {
        foreach ($direction in @('Inbound','Outbound')) {
          $ruleName = 'PakerCatalogSmoke-' + $id + '-' + $direction + '-' + [guid]::NewGuid()
          $rule = New-NetFirewallRule -Name $ruleName -DisplayName $ruleName -Direction $direction -Program $exe -Action Block -Profile Any -Enabled True
          $ruleNames += $rule.Name
          $effective = Get-NetFirewallRule -Name $ruleName -PolicyStore ActiveStore
          if (!$effective -or $effective.Action -ne 'Block' -or $effective.Enabled -ne 'True') { throw 'App firewall block not effective; do not launch' }
        }
        $argsForApp = '--user-data-dir="' + $profile + '"'
        if ($id -eq 'audio-discs') {
          if (@(Get-NetTCPConnection -LocalPort 9333 -ErrorAction SilentlyContinue).Count) { throw 'Debug port already in use' }
          $argsForApp += ' --remote-debugging-address=127.0.0.1 --remote-debugging-port=9333'
        }
        $proc = Start-Process -FilePath $exe -ArgumentList $argsForApp -PassThru
        $running = @()
        for ($i=0; $i -lt 30; $i++) {
          Start-Sleep -Seconds 1
          $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 })
          if ($running.Count) { break }
        }
        if (!$running.Count) { throw 'No installed application window observed' }
        Start-Sleep -Seconds 5
        if (!(@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 }).Count)) { throw 'Application window did not persist' }
        if ($id -eq 'audio-discs') {
          $listeners = @(Get-NetTCPConnection -LocalPort 9333 -State Listen -ErrorAction Stop)
          if (!$listeners.Count -or @($listeners | Where-Object { $_.LocalAddress -notin @('127.0.0.1','::1') }).Count) { throw 'Refuse non-loopback or missing debugger' }
          if (@($listeners | Where-Object { $_.OwningProcess -ne $proc.Id }).Count) { throw 'Unexpected debugger process' }
          & node "$PSScriptRoot/audio-local-test.mjs" $dir
          if ($LASTEXITCODE -ne 0) { throw 'Synthetic file conversion test failed' }
        }
        Write-Host 'Installed app window remained open; no hardware tests or real media operations requested'
      } finally {
        Stop-App $path
        foreach ($ruleName in $ruleNames) { Remove-NetFirewallRule -Name $ruleName -ErrorAction Stop }
      }
      Stop-App $path
      $un = Join-Path $path 'Odinstaluj.exe'
      if (!(Test-Path $un -PathType Leaf)) { throw 'Expected uninstaller missing' }
      Invoke-Installer $un
      for ($i=0; $i -lt 30 -and (Find-Installed $p); $i++) { Start-Sleep -Seconds 2 }
      if (Find-Installed $p) { throw 'Registry entry remains after uninstall' }
      if (Test-Path $exe) { throw 'Executable remains after uninstall' }
      $desktopDirs = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('CommonDesktopDirectory')) | Where-Object { $_ }
      foreach ($desktop in $desktopDirs) {
        foreach ($shortcut in $p.shortcuts) {
          if (Test-Path (Join-Path $desktop $shortcut)) { throw 'Known desktop shortcut remains after uninstall' }
        }
      }
      Write-Host "RESULT: $id WINDOWS_STARTUP PASS (app firewall blocked; no actual hardware or physical media operations, NotSigned is not approval)"
    } else {
      Write-Host "RESULT: $id WINDOWS_STATIC PASS (no execution; Defender scan=$scan; NotSigned is not approval)"
    }
  } catch {
    $failures.Add($id)
    Write-Host "RESULT: $id WINDOWS FAIL: $($_.Exception.Message)"
  } finally {
    if (Test-Path $dir) { Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue }
  }
}
if ($failures.Count) { throw "Portfolio checks failed: $($failures -join ', ')" }
