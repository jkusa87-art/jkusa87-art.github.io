param([Parameter(Mandatory=$true)][string]$Installer,[Parameter(Mandatory=$true)][string]$AppDirectory,[Parameter(Mandatory=$true)][string]$PublisherSubject)
$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($PublisherSubject)) {throw 'Expected publisher subject is required'}
function Verify-Pe([string]$File,[bool]$PinPublisher) {
    $signature = Get-AuthenticodeSignature -LiteralPath $File
    if ($signature.Status -ne 'Valid' -or $null -eq $signature.SignerCertificate) {
        throw "Untrusted PE signature: $(Split-Path -Leaf $File) / $($signature.Status)"
    }
    if ($PinPublisher) {
        if ($signature.SignerCertificate.Subject -cne $PublisherSubject) {throw "Unexpected publisher: $(Split-Path -Leaf $File)"}
        if ($null -eq $signature.TimeStamperCertificate) {throw "No timestamp: $(Split-Path -Leaf $File)"}
    }
}
Verify-Pe $Installer $true
$main = Join-Path $AppDirectory 'File Manager AI by Paker.exe'
Verify-Pe $main $true
$files = @(Get-ChildItem -LiteralPath $AppDirectory -File -Recurse | Where-Object { $_.Extension -in @('.exe','.dll','.node') })
if ($files.Count -lt 2) {throw 'Unexpected application payload'}
foreach ($f in $files) {Verify-Pe $f.FullName $false}
Write-Host "PASS: trusted timestamped publisher identity and $($files.Count) signed PE files"
