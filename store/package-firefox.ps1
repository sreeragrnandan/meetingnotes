# Builds the Firefox Add-ons upload: dist/meeting-notes-firefox-<version>.zip. Same files as the Chrome zip,
# except manifest.json: the keys in store/firefox/manifest.json replace the ones in manifest.json (null removes a key).
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File store\package-firefox.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content (Join-Path $root 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$changes = Get-Content (Join-Path $PSScriptRoot 'firefox\manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($p in $changes.PSObject.Properties) {
  $manifest.PSObject.Properties.Remove($p.Name)
  if ($null -ne $p.Value) { $manifest | Add-Member -NotePropertyName $p.Name -NotePropertyValue $p.Value }
}
$json = $manifest | ConvertTo-Json -Depth 20

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist "meeting-notes-firefox-$($manifest.version).zip"
if (Test-Path $zipPath) { Remove-Item $zipPath }

$files = @(Get-Item (Join-Path $root 'LICENSE'), (Join-Path $root 'NOTICE')) +
         @(Get-ChildItem (Join-Path $root 'icons') -Recurse -File) +
         @(Get-ChildItem (Join-Path $root 'src') -Recurse -File)

$zip = [IO.Compression.ZipFile]::Open($zipPath, 'Create')
try {
  $stream = $zip.CreateEntry('manifest.json').Open()
  $bytes = (New-Object Text.UTF8Encoding $false).GetBytes($json)
  $stream.Write($bytes, 0, $bytes.Length)
  $stream.Dispose()
  foreach ($f in $files) {
    $name = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $name, 'Optimal') | Out-Null
  }
} finally { $zip.Dispose() }

$size = [math]::Round((Get-Item $zipPath).Length / 1KB)
Write-Host "Built $zipPath ($($files.Count + 1) files, $size KB). Upload it at https://addons.mozilla.org/developers/"
