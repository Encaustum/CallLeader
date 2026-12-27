param([string]$Ffmpeg='ffmpeg.exe')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
New-Item -ItemType Directory -Path '.work' -Force | Out-Null
$media=Join-Path (Get-Location) '.work\silence.wav'
node tools/silent.cjs
function New-CallLeaderFixture {
    param([string]$Target,[int]$Start,[double]$Seconds,[string[]]$Options)
    & $Ffmpeg -y -loglevel error -nostdin -ss $Start -t $Seconds -i $media @Options $Target
    if($LASTEXITCODE -ne 0){throw "Cannot create $Target"}
}
New-CallLeaderFixture -Target '.work\test-source.mp3' -Start 0 -Seconds 38.6 -Options @(
    '-c:a','libmp3lame','-metadata',('title='+(-join([char[]]@(0x79BB,0x7EBF,0x5BFC,0x5165,0x6D4B,0x8BD5)))),'-metadata','artist=CallLeader QA')
New-CallLeaderFixture -Target '.work\drills.wav' -Start 0 -Seconds 22 -Options @('-map','0:a:0','-map_metadata','-1','-ac','1','-ar','22050','-c:a','pcm_s16le')
New-CallLeaderFixture -Target '.work\check.flac' -Start 0 -Seconds 33 -Options @('-map','0:a:0','-map_metadata','-1','-ac','1','-ar','22050','-c:a','flac')
New-CallLeaderFixture -Target '.work\sample.m4a' -Start 10 -Seconds 35 -Options @('-map','0:a:0','-map_metadata','-1','-ac','2','-c:a','aac','-b:a','160k')
