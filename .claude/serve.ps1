param([string]$File, [int]$Port = 8765)
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
$root = Split-Path (Resolve-Path $File)
$head = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'
while ($l.IsListening) {
  $c = $l.GetContext()
  $path = $c.Request.Url.AbsolutePath.TrimStart('/')
  if ($path -match '^img/[\w-]+\.jpg$' -and (Test-Path (Join-Path $root $path))) {
    $b = [IO.File]::ReadAllBytes((Join-Path $root $path))
    $c.Response.ContentType = 'image/jpeg'
  } else {
    $b = [Text.Encoding]::UTF8.GetBytes($head + [IO.File]::ReadAllText($File, [Text.Encoding]::UTF8) + '</body></html>')
    $c.Response.ContentType = 'text/html; charset=utf-8'
  }
  $c.Response.OutputStream.Write($b, 0, $b.Length)
  $c.Response.Close()
}
