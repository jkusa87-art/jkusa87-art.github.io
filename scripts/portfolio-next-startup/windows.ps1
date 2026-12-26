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
    # Wi-Fi scan runs automatically on startup. Refuse when WLAN hardware is observed
    # or the disposable runner's adapter inventory is not available. Never modify adapter state.
    if ($id -eq 'wifi-scanner') {
      $adapters = @(Get-NetAdapter -IncludeHidden -ErrorAction Stop)
      if (!$adapters.Count) { throw 'Cannot establish adapter inventory' }
      $wireless = @($adapters | Where-Object {
        !$_.PSObject.Properties['NdisPhysicalMedium'] -or ([string]$_.NdisPhysicalMedium -match '802\.11|Wireless|Native|^(1|9)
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
      # Audited release sources: no file manipulations or user-triggered scanning.
      # No WLAN hardware is permitted for automatic Wi-Fi enumeration.
      if ($id -notin @('file-manager-ai','ip-scanner','wifi-scanner')) { throw 'Startup not authorized' }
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
        $proc = Start-Process -FilePath $exe -ArgumentList ('--user-data-dir="' + $profile + '"') -PassThru
        $running = @()
        for ($i=0; $i -lt 30; $i++) {
          Start-Sleep -Seconds 1
          $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 })
          if ($running.Count) { break }
        }
        if (!$running.Count) { throw 'No installed application window observed' }
        Start-Sleep -Seconds 5
        if (!(@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 }).Count)) { throw 'Application window did not persist' }
        Write-Host 'Installed app window remained open; no file changes or user-triggered network scanning requested'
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
      Write-Host "RESULT: $id WINDOWS_STARTUP PASS (app firewall blocked; no real WLAN or user-triggered network scan; startup only, NotSigned is not approval)"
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
) -or ("$($_.Name) $($_.InterfaceDescription)" -match '(?i)wi.?fi|wireless|wlan|802\.11')
      })
      $cim = @(Get-CimInstance Win32_NetworkAdapter -ErrorAction Stop)
      if (!$cim.Count) { throw 'Cannot establish CIM adapter inventory' }
      $cimWireless = @($cim | Where-Object { $_.AdapterTypeID -eq 9 -or "$($_.Name) $($_.Description)" -match '(?i)wi.?fi|wireless|wlan|802\.11' })
      if ($wireless.Count -or $cimWireless.Count) { throw 'Possible WLAN adapter present; refuse automatic scan' }
      Write-Host 'No WLAN adapter observed on disposable runner; no live wireless scan'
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
      # Only these two audited release sources have user-triggered network or
      # backup operations. Use a fresh profile, no interactions and block this
      # executable's ingress/egress on the disposable hosted VM.
      if ($id -notin @('backup','speedtest')) { throw 'Startup not authorized' }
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
        $proc = Start-Process -FilePath $exe -ArgumentList ('--user-data-dir="' + $profile + '"') -PassThru
        $running = @()
        for ($i=0; $i -lt 30; $i++) {
          Start-Sleep -Seconds 1
          $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 })
          if ($running.Count) { break }
        }
        if (!$running.Count) { throw 'No installed application window observed' }
        Start-Sleep -Seconds 5
        if (!(@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 }).Count)) { throw 'Application window did not persist' }
        if ($id -eq 'backup' -and (Test-Path (Join-Path $profile 'jobs.json'))) {
          $saved = @(Get-Content (Join-Path $profile 'jobs.json') -Raw | ConvertFrom-Json)
          if ($saved.Count) { throw 'Unexpected saved backup jobs' }
        }
        Write-Host 'Installed app window remained open; no network measurement or backup execution requested'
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
      Write-Host "RESULT: $id WINDOWS_STARTUP PASS (app firewall blocked; no real network/backup action, NotSigned is not approval)"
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
