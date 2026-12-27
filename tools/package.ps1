[CmdletBinding()]
param([string]$File='CallLeader-1.2-win-x64.zip')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if($File -notmatch '^[A-Za-z0-9._-]+\.zip$'){throw 'Use a plain ZIP filename in the project folder.'}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=Join-Path (Get-Location) $File
$dir=Join-Path (Get-Location) 'CallLeader'
$manual=(-join([char[]]@(0x4F7F,0x7528,0x8BF4,0x660E)))+'.txt'
$manifest=@('CallLeader.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll',
 'WebView2Loader.dll',$manual,'app/index.html','app/app.js','app/style.css','app/assets/icon.svg','app/assets/kokoro.jpg',
 'app/assets/kokoro.mp3','licenses/three.txt','licenses/WebView2.txt','licenses/WebView2-NOTICE.txt')
foreach($p in 10,22,27,28,33){
    $manifest+="app/assets/p$p.mp3"
    $manifest+="app/assets/p$p.jpg"
}
foreach($key in 'backbeat','ready','clap','jump','jump-still','swing','lift','fast','spin','hey','hey-still','sway','rest'){
    $manifest+="app/assets/poses/$key.webp"
}
foreach($part in $manifest){
    if(!(Test-Path -LiteralPath (Join-Path $dir $part) -PathType Leaf)){throw "Missing distribution file: $part"}
}
if(Test-Path -LiteralPath $zip){throw 'ZIP file already exists. Select a new filename with -File.'}
$out=[IO.Compression.ZipFile]::Open($zip,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try{
    foreach($part in $manifest){
        $entry=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($out,(Join-Path $dir $part),"CallLeader/$part",[IO.Compression.CompressionLevel]::Optimal)
    }
}finally{$out.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($zip)
try{
    if($check.Entries.Count -ne $manifest.Count){throw 'Bad ZIP entry count'}
    foreach($part in $manifest){
        $entry=$check.GetEntry("CallLeader/$part")
        $inStream=$entry.Open()
        try{$inner=(Get-FileHash -InputStream $inStream -Algorithm SHA256).Hash}
        finally{$inStream.Dispose()}
        $disk=(Get-FileHash -LiteralPath (Join-Path $dir $part) -Algorithm SHA256).Hash
        if($inner -ne $disk){throw "ZIP verification failed: $part"}
    }
    Write-Output ("Verified {0} files against the release folder." -f $manifest.Count)
}finally{$check.Dispose()}
Get-Item -LiteralPath $zip | Select-Object FullName,Length,LastWriteTime
