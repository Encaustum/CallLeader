$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$source='src'
$dest='CallLeader\app'
New-Item -ItemType Directory -Force -Path "$dest\assets\poses" | Out-Null
Copy-Item -Path "$source\assets\poses\*.webp" -Destination "$dest\assets\poses"
Copy-Item -LiteralPath "$source\index.html","$source\style.css" -Destination $dest
Copy-Item -LiteralPath "$source\assets\icon.svg" -Destination "$dest\assets"
# Reject stale media in an existing destination rather than including it by accident.
$media=Get-ChildItem -LiteralPath $dest -File -Recurse | Where-Object { $_.Extension -match '^\.(mp3|wav|m4a|flac|aac|ogg|opus|weba|webm|mp4|jpg|jpeg|lrc)$' }
if($media){ throw "Move legacy media out of the build folder before building: $($media.FullName -join ', ')" }
Copy-Item -LiteralPath 'NOTICE.md' -Destination 'CallLeader'
$lic='CallLeader\licenses'
New-Item -ItemType Directory $lic -Force | Out-Null
Copy-Item -LiteralPath '.work\packages\three\LICENSE' -Destination "$lic\three.txt"
Copy-Item -LiteralPath '.work\packages\webview2\LICENSE.txt' -Destination "$lic\WebView2.txt"
Copy-Item -LiteralPath '.work\packages\webview2\NOTICE.txt' -Destination "$lic\WebView2-NOTICE.txt"
$manual=(-join([char[]]@(0x4F7F,0x7528,0x8BF4,0x660E)))+'.txt'
$body=[IO.File]::ReadAllText((Resolve-Path -LiteralPath "$source\manual.txt")).Replace("`r`n","`n").Replace("`n","`r`n")
[IO.File]::WriteAllText((Join-Path (Get-Location) "CallLeader\$manual"),$body,[Text.UTF8Encoding]::new($true))
& .\.work\packages\esbuild\esbuild.exe src/main.js --bundle --alias:three=./.work/packages/three/build/three.module.js --outfile=CallLeader/app/app.js --minify --target=chrome110 --charset=utf8 --format=iife
if ($LASTEXITCODE -ne 0){throw 'Frontend build failed'}
