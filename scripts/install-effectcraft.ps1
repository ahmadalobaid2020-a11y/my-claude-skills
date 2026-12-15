<#
  Installs EffectCraft on Windows and connects it to Claude Code.
    https://github.com/storytold/effectcraft   (MIT OR Apache-2.0; alpha software; x64 or ARM64)
  EffectCraft is an open-source motion graphics and compositing app (layers, keyframes, effects, 3D cameras,
  render queue) with its own MCP server, so Claude can build and render compositions in it.

  Run:  powershell -ExecutionPolicy Bypass -File scripts\install-effectcraft.ps1

  Downloads the newest stable release's installer for this computer, checks its SHA-256 against the release's
  SHA256SUMS.txt, installs it for your account (no administrator prompt), then registers the `effectcraft` MCP
  server with Claude Code when the `claude` command exists. The skills are installed by install.sh, or with:
    npx skills add dnviti/artcraft-skills --skill effectcraft-motion -a claude-code -g -y
#>
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$arch = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
$suffix = if ($arch -eq "ARM64") { "-windows-arm64.msi" } else { "-windows-x64.msi" }

# releases/latest is the newest stable release: the nightly builds are pre-releases.
$r = Invoke-RestMethod "https://api.github.com/repos/storytold/effectcraft/releases/latest" -Headers @{ "User-Agent" = "install-effectcraft" }
$installer = $r.assets | Where-Object { $_.name -like "effectcraft-*$suffix" } | Select-Object -First 1
$sums = $r.assets | Where-Object { $_.name -eq "SHA256SUMS.txt" } | Select-Object -First 1
if (-not $installer) { throw "The newest EffectCraft release has no Windows installer for this computer." }
if (-not $sums) { throw "The release has no SHA256SUMS.txt, so the download cannot be checked." }

$dir = Join-Path $env:TEMP "effectcraft-install"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$msi = Join-Path $dir $installer.name
Write-Host "Downloading $($installer.name) ..."
Invoke-WebRequest $installer.browser_download_url -OutFile $msi -UseBasicParsing
$list = (Invoke-WebRequest $sums.browser_download_url -UseBasicParsing).Content
if ($list -is [byte[]]) { $list = [Text.Encoding]::UTF8.GetString($list) }

$want = $null
foreach ($line in ($list -split "`n")) {
    $parts = $line.Trim() -split "\s+"
    if ($parts.Count -ge 2 -and $parts[1].TrimStart("*") -eq $installer.name) { $want = $parts[0] }
}
$got = (Get-FileHash $msi -Algorithm SHA256).Hash
if (-not $want -or $got -ne $want) {
    Remove-Item $msi -Force
    throw "Checksum mismatch for $($installer.name): the download was deleted and nothing was installed."
}

Write-Host "Checksum OK. Installing ..."
$p = Start-Process msiexec.exe -ArgumentList "/i", "`"$msi`"", "/passive" -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "The installer ended with code $($p.ExitCode)." }

$cli = Join-Path $env:LOCALAPPDATA "Programs\ArtCraft\EffectCraft\effectcraft-cli.exe"
if (-not (Test-Path $cli)) {
    Write-Host "EffectCraft is installed, but effectcraft-cli.exe is not at $cli."
    Write-Host "Register it yourself:  claude mcp add effectcraft --scope user -- <path to effectcraft-cli.exe> mcp"
    exit 0
}
if (Get-Command claude -ErrorAction SilentlyContinue) {
    & claude mcp get effectcraft *> $null
    if ($LASTEXITCODE -ne 0) { & claude mcp add effectcraft --scope user -- $cli mcp }
    Write-Host "Done. Restart Claude Code, then ask it for a motion graphic in EffectCraft."
} else {
    Write-Host "Done. Claude Code was not found; once it is installed, run:"
    Write-Host "  claude mcp add effectcraft --scope user -- `"$cli`" mcp"
}
