param([Parameter(Mandatory=$true)][string]$PreviousDirectory,[Parameter(Mandatory=$true)][string]$Candidate)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_OS -ne 'Windows') { throw 'Disposable Windows CI only' }
$uninstallRoot = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall'
function Entries {
    @(Get-ChildItem -LiteralPath $uninstallRoot -ErrorAction SilentlyContinue | ForEach-Object { Get-ItemProperty -LiteralPath $_.PSPath } | Where-Object { $_.DisplayName -like 'File Manager AI by Paker*' })
}
function Install-Test([string]$Path) {
    $p = Start-Process -FilePath (Resolve-Path -LiteralPath $Path) -ArgumentList '/S' -Wait -PassThru
    if ($p.ExitCode -ne 0) { throw "Installer exit code $($p.ExitCode)" }
}
function Read-Entry([string]$Version) {
    $items = @(Entries)
    if ($items.Count -ne 1 -or $items[0].DisplayVersion -ne $Version) { throw "Expected a unique HKCU entry for $Version" }
    $entry = $items[0]
    $exe = ([string]$entry.DisplayIcon -replace ',0$','').Trim('"')
    if (-not [IO.Path]::IsPathFullyQualified($exe) -or -not $exe.StartsWith($env:LOCALAPPDATA+'\',[StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Unexpected app executable' }
    [pscustomobject]@{ Key=$entry.PSChildName; Exe=$exe; Version=$entry.DisplayVersion; Uninstall=$entry.UninstallString }
}
function Launch-Test([string]$Exe) {
    $process = Start-Process -FilePath $Exe -PassThru
    try {
        Start-Sleep -Seconds 8
        $process.Refresh()
        if ($process.HasExited) { throw "Application exited early: $($process.ExitCode)" }
        Write-Host "PASS: application process starts"
        if ($process.MainWindowHandle -ne 0) { Write-Host 'PASS: native window exists' }
        else { Write-Host 'SKIP: window handle not exposed by hosted session' }
    } finally {
        if (!$process.HasExited) { Stop-Process -Id $process.Id -Force; $process.WaitForExit() }
        Start-Sleep -Seconds 2
    }
}
if (@(Entries).Count -ne 0) { throw 'Refusing existing installation on test host' }
$previous = Join-Path $PreviousDirectory 'File-Manager-AI-Windows-TEST.exe'
$checksum = (Get-Content -LiteralPath (Join-Path $PreviousDirectory 'SHA256SUMS.txt') -Raw).Trim()
$expected = [regex]::Match($checksum,'^([0-9a-fA-F]{64})\s+File-Manager-AI-Windows-TEST\.exe { throw 'Previous installer checksum mismatch' }
Write-Host 'PASS: previous build artifact checksum matches'
Install-Test $previous
$old = Read-Entry '0.9.0-alpha.1'
Launch-Test $old.Exe
$paths = @((Join-Path $env:APPDATA 'File Manager AI by Paker'),(Join-Path $env:APPDATA 'file-manager-ai-by-paker')) | Where-Object { Test-Path -LiteralPath $_ -PathType Container }
if (@($paths).Count -eq 0) { throw 'No known app user-data directory after startup' }
$markers = @($paths | ForEach-Object { Join-Path $_ 'paker-ci-synthetic-data.txt' })
foreach ($marker in $markers) { Set-Content -LiteralPath $marker -Value 'paker-ci-sentinel' -Encoding ascii }
Install-Test $Candidate
$new = Read-Entry '0.9.0-alpha.2'
if ($old.Key -ne $new.Key -or $old.Exe -ne $new.Exe) { throw 'Upgrade changed registry identity or application location' }
Launch-Test $new.Exe
foreach ($marker in $markers) {
    if (!(Test-Path -LiteralPath $marker) -or (Get-Content -LiteralPath $marker -Raw).Trim() -ne 'paker-ci-sentinel') { throw 'Upgrade lost synthetic app data' }
}
Write-Host 'PASS: old-to-new upgrade preserved HKCU registry identity, install location and synthetic app data'
$uninstallMatch = [regex]::Match([string]$new.Uninstall,'^"([^"]+)"\s+/currentuser$')
if (!$uninstallMatch.Success) { throw 'Unexpected current-user uninstaller arguments' }
$uninstaller = $uninstallMatch.Groups[1].Value
if ((Split-Path -Parent $uninstaller) -ne (Split-Path -Parent $new.Exe) -or !(Test-Path -LiteralPath $uninstaller -PathType Leaf)) { throw 'Unexpected uninstaller location' }
$p = Start-Process -FilePath $uninstaller -ArgumentList '/currentuser','/S' -Wait -PassThru
if ($p.ExitCode -ne 0 -or @(Entries).Count -ne 0 -or (Test-Path -LiteralPath $new.Exe)) { throw 'Uninstall failed' }
foreach ($marker in $markers) {
    if (!(Test-Path -LiteralPath $marker) -or (Get-Content -LiteralPath $marker -Raw).Trim() -ne 'paker-ci-sentinel') { throw 'Default uninstall lost synthetic app data' }
}
Write-Host 'PASS: default uninstall removes registration and executable while preserving synthetic app data'
)
if (!$expected.Success) { throw 'Invalid previous checksum manifest' }
if ((Get-FileHash -LiteralPath $previous -Algorithm SHA256).Hash -ne $expected.Groups[1].Value) { throw 'Previous installer checksum mismatch' }
Write-Host 'PASS: previous build artifact checksum matches'
Install-Test $previous
$old = Read-Entry '0.9.0-alpha.1'
Launch-Test $old.Exe
$paths = @((Join-Path $env:APPDATA 'File Manager AI by Paker'),(Join-Path $env:APPDATA 'file-manager-ai-by-paker')) | Where-Object { Test-Path -LiteralPath $_ -PathType Container }
if (@($paths).Count -eq 0) { throw 'No known app user-data directory after startup' }
$markers = @($paths | ForEach-Object { Join-Path $_ 'paker-ci-synthetic-data.txt' })
foreach ($marker in $markers) { Set-Content -LiteralPath $marker -Value 'paker-ci-sentinel' -Encoding ascii }
Install-Test $Candidate
$new = Read-Entry '0.9.0-alpha.2'
if ($old.Key -ne $new.Key -or $old.Exe -ne $new.Exe) { throw 'Upgrade changed registry identity or application location' }
Launch-Test $new.Exe
foreach ($marker in $markers) {
    if (!(Test-Path -LiteralPath $marker) -or (Get-Content -LiteralPath $marker -Raw).Trim() -ne 'paker-ci-sentinel') { throw 'Upgrade lost synthetic app data' }
}
Write-Host 'PASS: old-to-new upgrade preserved HKCU registry identity, install location and synthetic app data'
$uninstallMatch = [regex]::Match([string]$new.Uninstall,'^"([^"]+)"\s+/currentuser$')
if (!$uninstallMatch.Success) { throw 'Unexpected current-user uninstaller arguments' }
$uninstaller = $uninstallMatch.Groups[1].Value
if ((Split-Path -Parent $uninstaller) -ne (Split-Path -Parent $new.Exe) -or !(Test-Path -LiteralPath $uninstaller -PathType Leaf)) { throw 'Unexpected uninstaller location' }
$p = Start-Process -FilePath $uninstaller -ArgumentList '/currentuser','/S' -Wait -PassThru
if ($p.ExitCode -ne 0 -or @(Entries).Count -ne 0 -or (Test-Path -LiteralPath $new.Exe)) { throw 'Uninstall failed' }
foreach ($marker in $markers) {
    if (!(Test-Path -LiteralPath $marker) -or (Get-Content -LiteralPath $marker -Raw).Trim() -ne 'paker-ci-sentinel') { throw 'Default uninstall lost synthetic app data' }
}
Write-Host 'PASS: default uninstall removes registration and executable while preserving synthetic app data'
