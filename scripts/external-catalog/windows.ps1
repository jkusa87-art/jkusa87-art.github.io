$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$p = (Get-Content "$PSScriptRoot/first-wave.json" -Raw | ConvertFrom-Json) | Where-Object id -eq $env:PRODUCT_ID
if (!$p) { throw 'Unknown product' }
$dir = Join-Path $env:RUNNER_TEMP "pakersoft-external-$($p.id)"
New-Item -ItemType Directory -Force $dir | Out-Null
function Get-PinnedAsset($asset, $file) {
  $expectedPrefix = "https://github.com/$($p.repo)/releases/download/"
  if (!$asset.url.StartsWith($expectedPrefix) -or $asset.digest -notmatch '^sha256:[0-9a-f]{64}$') { throw 'Unexpected asset metadata' }
  & curl.exe --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 20 --max-time 180 --output $file $asset.url
  if ($LASTEXITCODE -ne 0) { throw "Download failed: $($asset.name)" }
  if ((Get-Item $file).Length -ne $asset.size) { throw 'Size mismatch' }
  $actual = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
  if ("sha256:$actual" -ne $asset.digest) { throw 'Hash mismatch' }
  $sig = Get-AuthenticodeSignature $file
  Write-Host "Download/hash OK: $($asset.name) SHA256=$actual; Authenticode=$($sig.Status)"
  if ($sig.Status -eq 'Valid') { Write-Host "Signer: $($sig.SignerCertificate.Subject)" }
  elseif ($sig.Status -ne 'NotSigned') { throw "Unexpected signature status: $($sig.Status)" }
  # A NotSigned file is not approved by this workflow for catalog publication.
  # Test only the pinned public vendor files in a disposable runner.
  $mp = Get-Command Get-MpComputerStatus -ErrorAction SilentlyContinue
  if ($mp) {
    $defender = Get-MpComputerStatus -ErrorAction SilentlyContinue
    if ($defender -and $defender.AntivirusEnabled) {
      Start-MpScan -ScanType CustomScan -ScanPath $file
      $hits = @(Get-MpThreatDetection -ErrorAction SilentlyContinue | Where-Object {
        @($_.Resources | Where-Object { $_ -like "*$file*" }).Count -gt 0
      })
      if ($hits.Count) { throw 'Defender detection on pinned installer' }
      if (!(Test-Path $file)) { throw 'Installer no longer present after scan' }
      Write-Host 'Defender custom scan completed; no matching recorded detections'
    } else { Write-Host 'Defender not enabled on runner; AV result UNVERIFIED' }
  } else { Write-Host 'Defender unavailable on runner; AV result UNVERIFIED' }
}
function Find-Installed {
  $keys = @("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)",
            "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)",
            "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\$($p.uninstall_key)")
  foreach ($k in $keys) { if (Test-Path $k) { return Get-ItemProperty $k } }
  return $null
}
function Invoke-Installer($file) {
  $proc = Start-Process -FilePath $file -ArgumentList '/S' -PassThru
  if (!$proc.WaitForExit(180000)) { throw "Installer timed out: $file" }
  if ($proc.ExitCode -ne 0 -and $proc.ExitCode -ne 3010) { throw "Installer exit code $($proc.ExitCode)" }
}
function Assert-Installed($version) {
  $reg = Find-Installed
  if (!$reg -or $reg.DisplayVersion -ne $version) { throw "Expected installed version $version" }
  if ($reg.Publisher -ne 'pakersoft.com' -and $reg.Publisher -ne 'PakerSoft') {
    # Only the exact pinned historical Office 0.65.35 artifact predates
    # the branding migration. The current installer must pass the strict gate.
    if ($p.id -eq 'office' -and $version -eq '0.65.35' -and $p.old_tag -eq $version -and $p.old_win.digest -eq 'sha256:b0b6d1e378fca6f6aad1900c76048a13e14b94e4a088e9122726d8f985b13085' -and ![string]::IsNullOrWhiteSpace($reg.Publisher)) {
      Write-Host 'Historical Office installer has legacy publisher; current installer must show PakerSoft'
    } else { throw "Unexpected publisher for $($p.id) version $version" }
  }
  $location = [IO.Path]::GetFullPath($reg.InstallLocation)
  $allowed = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, (Join-Path $env:LOCALAPPDATA 'Programs')) | Where-Object { $_ }
  if (!($allowed | Where-Object { $location.StartsWith($_ + '\', [StringComparison]::OrdinalIgnoreCase) })) { throw 'Unexpected install location' }
  $exe = Join-Path $location $p.exe
  if (!(Test-Path $exe -PathType Leaf)) { throw "Missing installed executable $exe" }
  Write-Host "Installed $version; verified publisher and executable"
  return $reg
}
function Stop-App($location) {
  Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and $_.Path.StartsWith($location + '\', [StringComparison]::OrdinalIgnoreCase)
  } | Stop-Process -Force -ErrorAction SilentlyContinue
}
if (Find-Installed) { throw 'Runner already contains the target app' }
$old = Join-Path $dir 'previous.exe'
$new = Join-Path $dir 'current.exe'
Get-PinnedAsset $p.old_win $old
Get-PinnedAsset $p.win $new
Invoke-Installer $old
$previous = Assert-Installed $p.old_tag
Stop-App $previous.InstallLocation
Invoke-Installer $new
$installed = Assert-Installed $p.tag
$path = [IO.Path]::GetFullPath($installed.InstallLocation)
$exe = Join-Path $path $p.exe
$process = Start-Process -FilePath $exe -PassThru
Start-Sleep -Seconds 10
$running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.Equals($exe,[StringComparison]::OrdinalIgnoreCase) })
if (!$running.Count) { throw 'Installed app did not remain running for smoke check' }
Write-Host 'Startup smoke check passed (no feature/UI claim)'
Stop-App $path
$un = Join-Path $path 'Odinstaluj.exe'
if (!(Test-Path $un -PathType Leaf)) { throw 'Expected uninstaller missing' }
Invoke-Installer $un
for ($i=0; $i -lt 30 -and (Find-Installed); $i++) { Start-Sleep -Seconds 2 }
if (Find-Installed) { throw 'Uninstall registry entry remains' }
if (Test-Path $exe) { throw 'Executable remains after uninstall' }
$desktopDirs = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('CommonDesktopDirectory')) | Where-Object { $_ }
foreach ($desktop in $desktopDirs) {
  if (Test-Path (Join-Path $desktop "$($p.shortcuts).lnk")) { throw 'Desktop shortcut remains after uninstall' }
}
Write-Host "PASS: $($p.id) $($p.old_tag) to $($p.tag), anonymous pinned installer hashes, install/upgrade/smoke/uninstall"
