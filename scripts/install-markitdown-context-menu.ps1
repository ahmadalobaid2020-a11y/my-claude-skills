<#
  Adds "Convert to Markdown (MarkItDown)" to the Windows right-click menu (current user, no admin).
  Installs microsoft/markitdown with pip, clones qCanoe/right-click-to-markdown into your user folder
  and runs its installer. Needs Python 3.10+ and git on PATH.

  Install:  powershell -ExecutionPolicy Bypass -File scripts\install-markitdown-context-menu.ps1
  Remove:   powershell -ExecutionPolicy Bypass -File scripts\install-markitdown-context-menu.ps1 -Uninstall

  The menu entry stores the path of the cloned folder, so do not move or delete it while the entry is installed.
#>
param([switch]$Uninstall)
$ErrorActionPreference = "Stop"

$dir = Join-Path $env:USERPROFILE "right-click-to-markdown"
$installer = Join-Path $dir "scripts\windows\install-markitdown-context-menu.ps1"

if ($Uninstall) {
    if (Test-Path -LiteralPath $installer) { & $installer -Uninstall }
    else { Write-Host "Nothing to remove: $dir is not there." }
    exit 0
}

python -m pip install --upgrade "markitdown[all]"
if ($LASTEXITCODE -ne 0) { throw "pip could not install markitdown." }

if (Test-Path -LiteralPath (Join-Path $dir ".git")) { git -C $dir pull --ff-only }
else { git clone --depth 1 https://github.com/qCanoe/right-click-to-markdown.git $dir }
if ($LASTEXITCODE -ne 0) { throw "git could not fetch qCanoe/right-click-to-markdown." }

& $installer
