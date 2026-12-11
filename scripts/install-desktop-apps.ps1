<#
  Installs seven free, open-source desktop apps on Windows with winget:
    ShareX     screenshots and screen recording          https://github.com/ShareX/ShareX
    HandBrake  shrink or convert video files             https://github.com/HandBrake/HandBrake
    Joplin     notes that sync between your devices      https://github.com/laurent22/joplin
    Bitwarden  password manager                          https://github.com/bitwarden/clients
    AppFlowy   notes, databases and project boards on your own devicehttps://github.com/AppFlowy-IO/AppFlowy
    Cap        screen recording with a share link        https://github.com/CapSoftware/Cap
    OpenWhispr dictation: speak and it types             https://github.com/OpenWhispr/openwhispr

  All:   powershell -ExecutionPolicy Bypass -File scripts\install-desktop-apps.ps1
  Some:  powershell -ExecutionPolicy Bypass -File scripts\install-desktop-apps.ps1 -Only HandBrake,Joplin

  Needs winget (App Installer, part of Windows 10 1809+ and Windows 11). An app that is already installed is upgraded.
#>
param([string[]]$Only)

$apps = [ordered]@{
    ShareX    = "ShareX.ShareX"
    HandBrake = "HandBrake.HandBrake"
    Joplin    = "Joplin.Joplin"
    Bitwarden = "Bitwarden.Bitwarden"
    AppFlowy  = "AppFlowy.AppFlowy"
    Cap       = "CapSoftware.Cap"
    OpenWhispr= "OpenWhispr.OpenWhispr"
}

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "winget was not found. Install 'App Installer' from the Microsoft Store, then run this again."
}

$names = if ($Only) { $Only } else { $apps.Keys }
$failed = @()
foreach ($name in $names) {
    if (-not $apps.Contains($name)) {
        Write-Host "Unknown app '$name'. Choose from: $($apps.Keys -join ', ')"
        $failed += $name
        continue
    }
    Write-Host "Installing $name ..."
    winget install --id $apps[$name] --exact --source winget --accept-package-agreements --accept-source-agreements
    # -1978335189: already installed and no newer version is available.
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne -1978335189) { $failed += $name }
}

if ($failed.Count) { Write-Host "Not installed: $($failed -join ', ')"; exit 1 }
Write-Host "Done."
