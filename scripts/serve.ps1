# Enkel lokal webserver for site/. Krever bare Windows PowerShell.
# Bruk:  powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
# Aapne deretter http://localhost:4173/
# (Filen er bevisst skrevet uten ae/oe/aa, fordi Windows PowerShell 5.1
#  leser skript uten BOM som ANSI.)

param([int]$Port = 4173)

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\site')).Path
$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.txt'  = 'text/plain; charset=utf-8'
  '.json' = 'application/json'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.png'  = 'image/png'
  '.webp' = 'image/webp'
  '.avif' = 'image/avif'
  '.ico'  = 'image/x-icon'
  '.woff2' = 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serverer $root paa http://localhost:$Port/  (Ctrl+C for aa stoppe)"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    # En feil i en enkelt foresporsel skal ikke stoppe serveren
    try {
      $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
      $path = [IO.Path]::GetFullPath((Join-Path $root $rel))

      # Mappe uten skraastrek til slutt: send videre, slik GitHub Pages gjor
      if ($path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path $path -PathType Container)) {
        $ctx.Response.StatusCode = 301
        $ctx.Response.RedirectLocation = $ctx.Request.Url.AbsolutePath + '/'
        Write-Host "301 $($ctx.Request.HttpMethod) $($ctx.Request.Url.AbsolutePath)"
        continue
      }
      $status = 200

      # Ikke server noe utenfor site/, og fall tilbake til 404-siden
      if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $path -PathType Leaf)) {
        $status = 404
        $path = Join-Path $root '404.html'
      }

      $bytes = [IO.File]::ReadAllBytes($path)
      $ext = [IO.Path]::GetExtension($path).ToLower()
      $ctx.Response.StatusCode = $status
      $ctx.Response.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $ctx.Response.Headers.Add('Cache-Control', 'no-store')
      $ctx.Response.ContentLength64 = $bytes.Length
      # HEAD-foresporsler skal ikke ha innhold
      if ($ctx.Request.HttpMethod -ne 'HEAD') {
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      }
      Write-Host "$status $($ctx.Request.HttpMethod) $($ctx.Request.Url.AbsolutePath)"
    }
    catch {
      Write-Host "Feil: $($_.Exception.Message)"
    }
    finally {
      try { $ctx.Response.Close() } catch {}
    }
  }
}
finally {
  $listener.Stop()
}
