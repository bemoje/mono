yarn dk build bfind
$tgz = npm pack .\.dist\apps\bfind --pack-destination $env:TEMP
npm install -g (Join-Path $env:TEMP $tgz)
