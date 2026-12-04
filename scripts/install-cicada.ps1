<#
  Installs Cicada on Windows: live bilingual subtitles, meeting notes and interpreting for whatever the computer plays.
    https://github.com/wquguru/cicada   (Apache-2.0; Windows 10 2004 or later, x64 or ARM64)

  Run:  powershell -ExecutionPolicy Bypass -File scripts\install-cicada.ps1

  Downloads the newest release that has a Windows installer for this computer, checks its SHA-256 against the
  release's checksums.txt, then opens the installer. Cicada is not in winget, so this goes to GitHub Releases.
  After installing, Cicada asks for an AI service key (Ling, OpenRouter, ZenMux or an OpenAI-compatible service).
#>
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$arch = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
$suffix = if ($arch -eq "ARM64") { "-Windows-ARM64.exe" } else { "-Windows-x64.exe" }

# A release carries only the platforms that changed, so take the newest one that has a Windows installer.
$releases = Invoke-RestMethod "https://api.github.com/repos/wquguru/cicada/releases?per_page=30" -Headers @{ "User-Agent" = "install-cicada" }
$installer = $null
foreach ($r in $releases) {
    if ($r.draft -or $r.prerelease) { continue }
    $installer = $r.assets | Where-Object { $_.name -like "Cicada-*$suffix" } | Select-Object -First 1
    if ($installer) { $sums = $r.assets | Where-Object { $_.name -eq "checksums.txt" } | Select-Object -First 1; break }
}
if (-not $installer) { throw "No Cicada release with a Windows installer was found." }
if (-not $sums) { throw "The release has no checksums.txt, so the download cannot be checked." }

$dir = Join-Path $env:TEMP "cicada-install"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$exe = Join-Path $dir $installer.name
Write-Host "Downloading $($installer.name) ..."
Invoke-WebRequest $installer.browser_download_url -OutFile $exe -UseBasicParsing
$list = (Invoke-WebRequest $sums.browser_download_url -UseBasicParsing).Content
if ($list -is [byte[]]) { $list = [Text.Encoding]::UTF8.GetString($list) }

$want = $null
foreach ($line in ($list -split "`n")) {
    $parts = $line.Trim() -split "\s+"
    if ($parts.Count -ge 2 -and $parts[1].TrimStart("*") -eq $installer.name) { $want = $parts[0] }
}
$got = (Get-FileHash $exe -Algorithm SHA256).Hash
if (-not $want -or $got -ne $want) {
    Remove-Item $exe -Force
    throw "Checksum mismatch for $($installer.name): the download was deleted and nothing was installed."
}

Write-Host "Checksum OK. Opening the installer ..."
Start-Process $exe -Wait
Write-Host "Done. Open Cicada from the Start menu."
