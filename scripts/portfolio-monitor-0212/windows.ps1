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

if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $ids.Count -ne 1 -or $ids[0] -ne 'monitor') { throw 'Hosted ephemeral runner required' }
$p = $manifest.products[0]
$dir = Join-Path $env:RUNNER_TEMP 'pakersoft-monitor-0212'
$rules = @()
$user = 'PakerSmoke' + (Get-Random -Maximum 999999)
$created = $false
$location = $null
function DriverSnapshot { @(Get-CimInstance Win32_SystemDriver | ForEach-Object Name | Sort-Object -Unique) }
try {
  if (Find-Installed $p) { throw 'Runner already contains the target app' }
  if (@(Get-CimInstance Win32_SystemDriver | Where-Object { $_.Name -match 'PawnIO|WinRing|LibreHardwareMonitor' }).Count) { throw 'Existing hardware driver: do not launch' }
  $driversBefore = DriverSnapshot
  New-Item -ItemType Directory -Force $dir | Out-Null
  $new = Join-Path $dir 'current.exe'
  $old = Join-Path $dir 'previous.exe'
  if (!(Get-PinnedAsset $p $p.win $new)) { throw 'Current Defender scan unavailable' }
  if (!(Get-PinnedAsset $p $p.old_win $old)) { throw 'Previous Defender scan unavailable' }
  Invoke-Installer $old
  $previous = Assert-Installed $p $p.old_tag $false
  if (@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($previous.InstallLocation + '\', [StringComparison]::OrdinalIgnoreCase) }).Count) { throw 'Old app unexpectedly launched; abort' }
  Invoke-Installer $new
  $installed = Assert-Installed $p $p.tag $true
  $location = [IO.Path]::GetFullPath($installed.InstallLocation)
  $exe = Join-Path $location $p.exe
  if (@(Compare-Object $driversBefore (DriverSnapshot)).Count) { throw 'Driver inventory changed during installation' }
  $fw = @(Get-NetFirewallProfile -PolicyStore ActiveStore)
  if (!$fw.Count -or @($fw | Where-Object { !$_.Enabled }).Count) { throw 'Firewall not enabled' }
  foreach ($bin in Get-ChildItem -LiteralPath $location -Filter '*.exe' -Recurse -File) {
    foreach ($direction in @('Inbound','Outbound')) {
      $name = 'PakerMonitorSmoke-' + [guid]::NewGuid()
      $rule = New-NetFirewallRule -Name $name -DisplayName $name -Direction $direction -Program $bin.FullName -Action Block -Profile Any -Enabled True
      $rules += $rule.Name
      $effective = Get-NetFirewallRule -Name $name -PolicyStore ActiveStore
      if (!$effective -or $effective.Action -ne 'Block' -or $effective.Enabled -ne 'True') { throw 'App firewall block not effective' }
    }
  }
  $password = ConvertTo-SecureString ('M0n!' + [guid]::NewGuid().ToString('N') + 'x') -AsPlainText -Force
  $account = New-LocalUser -Name $user -Password $password -Description 'Disposable standard-user catalogue smoke'
  $created = $true
  $usersGroup = Get-LocalGroup -SID 'S-1-5-32-545'
  Add-LocalGroupMember -Group $usersGroup -Member $account -ErrorAction SilentlyContinue
  $admins = Get-LocalGroup -SID 'S-1-5-32-544'
  if (@(Get-LocalGroupMember -Group $admins | Where-Object { $_.SID -eq $account.SID }).Count) { throw 'Unexpected administrator membership' }
  $credential = [pscredential]::new("$env:COMPUTERNAME\$user",$password)
  $process = Start-Process -FilePath $exe -Credential $credential -LoadUserProfile -WorkingDirectory $location -PassThru
  $running = $null
  for ($i=0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 })
    if ($running.Count) { break }
  }
  if (!$running.Count) { throw 'No installed application window observed' }
  foreach ($item in $running) {
    $record = Get-CimInstance Win32_Process -Filter "ProcessId=$($item.Id)"
    $owner = Invoke-CimMethod -InputObject $record -MethodName GetOwner
    if ($owner.ReturnValue -ne 0 -or $owner.User -ne $user) { throw 'App not running under isolated standard account' }
  }
  Start-Sleep -Seconds 5
  if (!(@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) -and $_.MainWindowHandle -ne 0 }).Count)) { throw 'Application window did not persist' }
  if (@(Compare-Object $driversBefore (DriverSnapshot)).Count) { throw 'Driver inventory changed at startup' }
  if (@(Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('winget.exe','consent.exe') }).Count) { throw 'Unexpected installer/elevation prompt' }
  Write-Host 'Standard account app window observed; no driver installation, no benchmark or physical-media action requested'
  Stop-App $location
  $un = Join-Path $location 'Odinstaluj.exe'
  if (!(Test-Path $un -PathType Leaf)) { throw 'Uninstaller missing' }
  Invoke-Installer $un
  for ($i=0; $i -lt 30 -and (Find-Installed $p); $i++) { Start-Sleep -Seconds 2 }
  if ((Find-Installed $p) -or (Test-Path $exe)) { throw 'Installation residue' }
  foreach ($desk in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('CommonDesktopDirectory'), [Environment]::GetFolderPath('CommonPrograms'))) {
    if ($desk -and (Test-Path (Join-Path $desk 'Monitor by Paker.lnk'))) { throw 'Shortcut residue' }
  }
  if (@(Compare-Object $driversBefore (DriverSnapshot)).Count) { throw 'Driver inventory changed' }
  Write-Host 'RESULT: monitor WINDOWS_STARTUP PASS (standard user, app network blocked, no driver installation or physical media action requested; NotSigned is not approval)'
} finally {
  if ($location) { Stop-App $location }
  foreach ($name in $rules) { Remove-NetFirewallRule -Name $name -ErrorAction Stop }
  if ($created) { Remove-LocalUser -Name $user -ErrorAction Stop }
  if (Test-Path $dir) { Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue }
}
