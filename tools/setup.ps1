# Restore only the build tools and libraries. No media is downloaded.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$cache=Join-Path (Get-Location) '.work\packages'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
function Restore-CallLeaderPackage {
    param([string]$Name,[string]$Uri,[string]$Sha256,[string]$File,[int]$Skip,[string[]]$Entries)
    $archive=Join-Path $cache $File
    $dest=Join-Path $cache $Name
    if(!(Test-Path -LiteralPath $archive)){
        Invoke-WebRequest -Uri $Uri -OutFile $archive -TimeoutSec 120 -UseBasicParsing
    }
    if((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $Sha256){
        throw "Package checksum mismatch: $archive"
    }
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    & tar.exe -xf $archive -C $dest --strip-components $Skip @Entries
    if($LASTEXITCODE -ne 0){throw "Package extraction failed: $Name"}
    Write-Output "Verified $Name"
}
Restore-CallLeaderPackage -Name 'three' -File 'three.tgz' -Skip 1 `
    -Uri 'https://registry.npmjs.org/three/-/three-0.180.0.tgz' `
    -Sha256 'AD66D724565EE29A2467277FA84DAA5ED0211D6B8D446E9EF29F6BAE0CD14144' `
    -Entries @('package/build/three.core.js','package/build/three.module.js','package/package.json',
        'package/LICENSE','package/examples/jsm/exporters/GLTFExporter.js','package/examples/jsm/loaders/GLTFLoader.js',
        'package/examples/jsm/utils/BufferGeometryUtils.js')
Restore-CallLeaderPackage -Name 'esbuild' -File 'esbuild.tgz' -Skip 1 `
    -Uri 'https://registry.npmjs.org/@esbuild/win32-x64/-/win32-x64-0.25.10.tgz' `
    -Sha256 'F9913D238894A47A6F56DF0079D262AA946F78BBBB8A9D289FB14EE5363D622B' -Entries @('package/esbuild.exe')
Restore-CallLeaderPackage -Name 'webview2' -File 'webview2.zip' -Skip 0 `
    -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg' `
    -Sha256 '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA' `
    -Entries @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll',
        'runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt')
