# Builds the Chrome Web Store upload: dist/meeting-notes-<version>.zip with only what the extension needs.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File store\package.ps1
# Writes entries with "/" separators itself: Windows PowerShell's Compress-Archive uses "\", which the store can reject.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json).version
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist "meeting-notes-$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath }

# Only the extension itself (plus LICENSE and NOTICE, which Apache 2.0 asks to ship): no docs, store/ or dist/.
$files = @(Get-Item (Join-Path $root 'manifest.json')) +
         @(Get-Item (Join-Path $root 'LICENSE'), (Join-Path $root 'NOTICE')) +
         @(Get-ChildItem (Join-Path $root 'icons') -Recurse -File) +
         @(Get-ChildItem (Join-Path $root 'src') -Recurse -File)

$zip = [IO.Compression.ZipFile]::Open($zipPath, 'Create')
try {
  foreach ($f in $files) {
    $name = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $name, 'Optimal') | Out-Null
  }
} finally { $zip.Dispose() }

$size = [math]::Round((Get-Item $zipPath).Length / 1KB)
Write-Host "Built $zipPath ($($files.Count) files, $size KB). Upload it at https://chrome.google.com/webstore/devconsole"
