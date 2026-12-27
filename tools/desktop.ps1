param([switch] $TestBuild)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$target=if ($TestBuild) {'.work\smoke'} else {'CallLeader'}
$wv='.work\packages\webview2'
New-Item -ItemType Directory -Path $target -Force | Out-Null
Copy-Item -LiteralPath "$wv\lib\net462\Microsoft.Web.WebView2.Core.dll","$wv\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$wv\runtimes\win-x64\native\WebView2Loader.dll" -Destination $target -Force
$params=@('/nologo','/optimize+','/target:winexe','/platform:x64','/codepage:65001',"/out:$target\CallLeader.exe",'/win32icon:desktop\CallLeader.ico','/win32manifest:desktop\app.manifest',
 "/r:$target\Microsoft.Web.WebView2.Core.dll","/r:$target\Microsoft.Web.WebView2.WinForms.dll",'/r:System.Windows.Forms.dll','/r:System.Drawing.dll','desktop\CallLeader.cs')
if ($TestBuild) {$params+=@('/define:SMOKE','tools\Smoke.cs')}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @params
if ($LASTEXITCODE -ne 0) {throw 'Desktop compilation failed'}
Get-Item -LiteralPath "$target\CallLeader.exe" | Select-Object FullName,Length,LastWriteTime
