# 物品写真を、アプリ用の小さいJPEG（img/P-xxx.jpg）に変換する
#   引数なし : Googleドライブから取り込んだ写真（base64のJSON）を変換
#   -From    : ダウンロードした写真のフォルダまたはZIP（P-xxx.Image.*.png など）を変換
param([string]$From = '', [string]$OutDir = 'img', [int]$Size = 240)
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
New-Item -ItemType Directory -Force $OutDir | Out-Null
$out = Resolve-Path $OutDir
$jpeg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 82L
$done = @()

function Save-Thumb([byte[]]$bytes, [string]$id) {
  $ms = New-Object IO.MemoryStream (,$bytes)
  $src = [Drawing.Image]::FromStream($ms)
  $k = [Math]::Min(1.0, $Size / [Math]::Max($src.Width, $src.Height))
  $w = [int]($src.Width * $k); $h = [int]($src.Height * $k)
  $bmp = New-Object Drawing.Bitmap $w, $h
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.Clear([Drawing.Color]::White)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.DrawImage($src, 0, 0, $w, $h)
  $bmp.Save((Join-Path $out "$id.jpg"), $jpeg, $ep)
  $g.Dispose(); $bmp.Dispose(); $src.Dispose(); $ms.Dispose()
}

if ($From) {
  $items = @()
  if ($From -like '*.zip') {
    $zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $From))
    foreach ($e in $zip.Entries) {
      if ($e.Name -notmatch '^(P-\d+)\..*\.(png|jpe?g)$') { continue }
      $s = $e.Open(); $m = New-Object IO.MemoryStream; $s.CopyTo($m); $s.Dispose()
      $items += ,@($matches[1], $m.ToArray())
    }
    $zip.Dispose()
  } else {
    foreach ($f in Get-ChildItem -LiteralPath $From -Recurse -File) {
      if ($f.Name -notmatch '^(P-\d+)\..*\.(png|jpe?g)$') { continue }
      $items += ,@($matches[1], [IO.File]::ReadAllBytes($f.FullName))
    }
  }
  foreach ($it in $items) { Save-Thumb $it[1] $it[0]; $done += $it[0] }
} else {
  $base = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.claude\projects'
  $proj = Get-ChildItem -LiteralPath $base | Where-Object { $_.Name -like '*scratch-2026-10-25-e24236' } | Select-Object -First 1
  foreach ($f in Get-ChildItem -LiteralPath $proj.FullName -Recurse -Filter '*download_file_content*.txt') {
    $j = [IO.File]::ReadAllText('\\?\' + $f.FullName) | ConvertFrom-Json
    if ($j.title -notmatch '^(P-\d+)\.') { continue }
    Save-Thumb ([Convert]::FromBase64String($j.content)) $matches[1]
    $done += $matches[1]
  }
}
"変換した写真: $($done.Count)枚 $($done -join ' ')"
