$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$source='src'
$dest='CallLeader\app'
New-Item -ItemType Directory -Force -Path "$dest\assets\poses" | Out-Null
Copy-Item -Path "$source\assets\poses\*.webp" -Destination "$dest\assets\poses"
Copy-Item -LiteralPath "$source\index.html","$source\style.css" -Destination $dest
Copy-Item -LiteralPath "$source\assets\icon.svg" -Destination "$dest\assets"
$masters=Get-Content -Raw -LiteralPath "$source\tracks.json" | ConvertFrom-Json
$tracks=@{}
foreach ($entry in $masters.PSObject.Properties) {
    $base=$entry.Name
    $media="$dest\assets\$base.mp3"
    Copy-Item -LiteralPath "$source\assets\$base.jpg" -Destination "$dest\assets"
    if(!(Test-Path -LiteralPath $media)){
        if(!$tracks.Count){
            foreach($file in (Get-ChildItem -File -Filter '*.mp3')){
                $tracks[(Get-FileHash -LiteralPath $file.FullName).Hash]=$file.FullName
            }
        }
        if(!$tracks[$entry.Value]){throw "Missing original MP3 for $base. Check the supplied files in the project root."}
        Copy-Item -LiteralPath $tracks[$entry.Value] -Destination $media
    }
    if((Get-FileHash -LiteralPath $media).Hash -ne $entry.Value){throw "The recording for $base changed. Check the chart before rebuilding."}
}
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
