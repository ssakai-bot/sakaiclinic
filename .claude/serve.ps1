param([string]$File, [int]$Port = 8765)
if ($env:PORT) { $Port = [int]$env:PORT }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
$root = Split-Path (Resolve-Path $File)
while ($l.IsListening) {
  $c = $l.GetContext()
  $path = $c.Request.Url.AbsolutePath.TrimStart('/')
  if ($path -match '^img/[\w-]+\.jpg$' -and (Test-Path (Join-Path $root $path))) {
    $b = [IO.File]::ReadAllBytes((Join-Path $root $path))
    $c.Response.ContentType = 'image/jpeg'
  } else {
    $b = [IO.File]::ReadAllBytes($(if ($path -eq 'zaiko.html') { Join-Path $root $path } else { (Resolve-Path $File).Path }))
    $c.Response.ContentType = 'text/html; charset=utf-8'
  }
  $c.Response.OutputStream.Write($b, 0, $b.Length)
  $c.Response.Close()
}
