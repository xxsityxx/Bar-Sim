# Minimal static file server for playing/testing BarShift Rush in a browser.
# Usage: powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8777]
param([int]$Port = 8777)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$types = @{ '.html' = 'text/html'; '.js' = 'text/javascript'; '.css' = 'text/css'; '.png' = 'image/png'; '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.mp3' = 'audio/mpeg' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "BarShift Rush running at http://localhost:$Port/"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($path -eq '') { $path = 'index.html' }
  if ($ctx.Request.HttpMethod -eq 'POST' -and $path -eq 'layout') {
    # The game's scene layout for the Blender preview (see blender/preview.py).
    $body = (New-Object IO.StreamReader($ctx.Request.InputStream)).ReadToEnd()
    [IO.File]::WriteAllText((Join-Path $root 'models\layout.json'), $body)
    $ctx.Response.StatusCode = 204
    $ctx.Response.Close()
    continue
  }
  $file = [IO.Path]::GetFullPath((Join-Path $root $path))
  if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $ext = [IO.Path]::GetExtension($file).ToLower()
    $ctx.Response.ContentType = $(if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' })
    $ctx.Response.Headers.Add('Cache-Control', 'no-store')
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else { $ctx.Response.StatusCode = 404 }
  $ctx.Response.Close()
}
