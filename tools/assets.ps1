param([ValidateSet('preview','bake','model-export','movie')][string]$Tool='preview')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$bundle=if ($Tool -eq 'model-export') {'model'} else {$Tool}
& .\.work\packages\esbuild\esbuild.exe "tools/$Tool.js" --bundle --alias:three=./.work/packages/three/build/three.module.js "--outfile=.work/$bundle.js" --format=iife --target=chrome110 --charset=utf8
if($LASTEXITCODE -ne 0){throw 'Cannot compile the asset tool'}
if ($Tool -eq 'preview') {
    $html='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:radial-gradient(ellipse at 45% 65%,#297ca1,#101932 70%,#0b1427);}</style><body><script src="preview.js"></script>'
    [IO.File]::WriteAllText((Join-Path (Get-Location) '.work\preview.html'),$html)
    New-Item -ItemType Directory -Path qa -Force | Out-Null
    & node.exe tools/render.cjs portrait
} else {
    & node.exe "tools/$Tool.cjs"
}
if($LASTEXITCODE -ne 0){throw "Asset check failed: $Tool"}
