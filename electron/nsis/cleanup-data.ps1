param(
  [string]$PointerFile = "",
  [string]$ExtraDataDir = "",
  [string]$DeleteExePath = "",
  [int]$WaitSeconds = 0
)

$ErrorActionPreference = "SilentlyContinue"

if ($WaitSeconds -gt 0) {
  Start-Sleep -Seconds $WaitSeconds
}

# Exact list of Electron / DeskWell owned entries (never touches user's personal files)
$DeskWellEntries = @(
  "Local Storage",
  "Session Storage",
  "Cache",
  "Code Cache",
  "GPUCache",
  "DawnCache",
  "DawnGraphiteCache",
  "DawnWebGPUCache",
  "Network",
  "Shared Dictionary",
  "blob_storage",
  "cache",
  "WebStorage",
  "Service Worker",
  "IndexedDB",
  "Dictionaries",
  "Crashpad",
  "Preferences",
  "Local State",
  "Cookies",
  "Cookies-journal",
  "TransportSecurity",
  "Trust Tokens",
  "Trust Tokens-journal",
  "lockfile",
  "app-icons-cache.json",
  "autostart-initialized.json",
  "storage-location.json"
)

function Remove-DeskWellEntriesSafely([string]$TargetDir) {
  if ([string]::IsNullOrWhiteSpace($TargetDir)) { return }
  try {
    $resolved = [System.IO.Path]::GetFullPath($TargetDir)
    $root = [System.IO.Path]::GetPathRoot($resolved)
    if (-not (Test-Path -LiteralPath $resolved)) { return }
    # Never run against a bare drive root like C:\ or D:\
    if ($resolved.TrimEnd('\') -eq $root.TrimEnd('\')) { return }

    foreach ($entry in $DeskWellEntries) {
      $itemPath = Join-Path $resolved $entry
      if (Test-Path -LiteralPath $itemPath) {
        Remove-Item -LiteralPath $itemPath -Recurse -Force -ErrorAction SilentlyContinue
      }
    }

    # Remove the folder itself ONLY if it is now completely empty
    $remaining = Get-ChildItem -LiteralPath $resolved -Force -ErrorAction SilentlyContinue
    if (-not $remaining -or $remaining.Count -eq 0) {
      Remove-Item -LiteralPath $resolved -Force -ErrorAction SilentlyContinue
    }
  } catch {
    # Ignore locked/inaccessible files
  }
}

$customDirs = New-Object System.Collections.Generic.List[string]
if (-not [string]::IsNullOrWhiteSpace($ExtraDataDir)) {
  $customDirs.Add($ExtraDataDir)
}

# Read saved custom storage folder pointer before removing default AppData
$pointerCandidates = New-Object System.Collections.Generic.List[string]
if (-not [string]::IsNullOrWhiteSpace($PointerFile)) {
  $pointerCandidates.Add($PointerFile)
}
if ($env:APPDATA) {
  $pointerCandidates.Add((Join-Path $env:APPDATA "DeskWell\storage-location.json"))
  $pointerCandidates.Add((Join-Path $env:APPDATA "deskwell\storage-location.json"))
}

foreach ($ptr in $pointerCandidates) {
  if (Test-Path -LiteralPath $ptr) {
    try {
      $json = Get-Content -LiteralPath $ptr -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($json -and $json.dataDir -and -not [string]::IsNullOrWhiteSpace($json.dataDir)) {
        $customDirs.Add([string]$json.dataDir)
      }
    } catch {
      # Ignore malformed pointer
    }
  }
}

# Also check temp uninstall metadata written by in-app Uninstall
if ($env:TEMP) {
  $tempMeta = Join-Path $env:TEMP "deskwell-uninstall-meta.json"
  if (Test-Path -LiteralPath $tempMeta) {
    try {
      $meta = Get-Content -LiteralPath $tempMeta -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($meta -and $meta.dataDir -and -not [string]::IsNullOrWhiteSpace($meta.dataDir)) {
        $customDirs.Add([string]$meta.dataDir)
      }
    } catch {
      # Ignore
    }
    Remove-Item -LiteralPath $tempMeta -Force -ErrorAction SilentlyContinue
  }
}

# Clean DeskWell files from any custom storage folder (preserving unrelated user files)
foreach ($dir in ($customDirs | Select-Object -Unique)) {
  Remove-DeskWellEntriesSafely $dir
}

# Remove DeskWell-owned AppData & LocalAppData directories completely
$appDirs = @()
if ($env:APPDATA) {
  $appDirs += (Join-Path $env:APPDATA "DeskWell")
  $appDirs += (Join-Path $env:APPDATA "deskwell")
}
if ($env:LOCALAPPDATA) {
  $appDirs += (Join-Path $env:LOCALAPPDATA "DeskWell")
  $appDirs += (Join-Path $env:LOCALAPPDATA "deskwell")
  $appDirs += (Join-Path $env:LOCALAPPDATA "deskwell-updater")
}

foreach ($d in ($appDirs | Select-Object -Unique)) {
  if (Test-Path -LiteralPath $d) {
    for ($i = 0; $i -lt 5; $i++) {
      Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue
      if (-not (Test-Path -LiteralPath $d)) { break }
      Start-Sleep -Milliseconds 500
    }
  }
}

# Remove any auto-start Run & StartupApproved registry values
foreach ($regKey in @(
  "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
  "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"
)) {
  foreach ($name in @("DeskWell", "electron.app.DeskWell", "com.deskwell.app")) {
    Remove-ItemProperty -Path $regKey -Name $name -ErrorAction SilentlyContinue
  }
}

# Optionally remove portable executable after app exit
if (-not [string]::IsNullOrWhiteSpace($DeleteExePath) -and (Test-Path -LiteralPath $DeleteExePath)) {
  for ($i = 0; $i -lt 5; $i++) {
    Remove-Item -LiteralPath $DeleteExePath -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath $DeleteExePath)) { break }
    Start-Sleep -Milliseconds 500
  }
}
