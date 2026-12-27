param([string]$Zip='CallLeader-1.3-win-x64.zip')
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class CallLeaderTestWindow {
    delegate bool Fn(IntPtr h,IntPtr p);
    [DllImport("user32.dll")] static extern bool EnumWindows(Fn cb,IntPtr arg);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h,StringBuilder t,int max);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
    public static string Window(int pid,bool endTest){
       string status="";
       EnumWindows((h,z)=>{
         uint id;GetWindowThreadProcessId(h,out id);
         if(pid!=id)return true;
         StringBuilder txt=new StringBuilder(350);GetWindowText(h,txt,txt.Capacity);
         if(txt.ToString().Contains("CallLeader")){
           status=txt.ToString();
           if(endTest)PostMessage(h,16,IntPtr.Zero,IntPtr.Zero);
           return false;
         }
         return true;
       },IntPtr.Zero);
       return status;
    }
}
"@

$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if($Zip -notmatch '^[A-Za-z0-9._-]+\.zip$'){throw 'Use a plain release filename.'}
$test=Join-Path (Get-Location) ('.work\package-test-'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $test | Out-Null
Expand-Archive -LiteralPath (Join-Path (Get-Location) $Zip) -DestinationPath $test
$exe=Join-Path $test 'CallLeader\CallLeader.exe'
$original=(Get-FileHash -LiteralPath 'CallLeader\CallLeader.exe').Hash
if((Get-FileHash -LiteralPath $exe).Hash -ne $original){throw 'Release check failed for native application'}
$previous=$env:WEBVIEW2_USER_DATA_FOLDER
$env:WEBVIEW2_USER_DATA_FOLDER=Join-Path $test 'webview-test-data'
$p=$null
try{
    $p=Start-Process -FilePath $exe -WorkingDirectory $test -PassThru -WindowStyle Hidden
    $ok=$false
    for($j=0;$j -lt 55;$j++){
        Start-Sleep -Milliseconds 240
        $p.Refresh()
        if ($p.HasExited){throw 'Test executable quit unexpectedly'}
        if([CallLeaderTestWindow]::Window($p.Id,$false) -match '.*\s.+\sCallLeader$'){$ok=$true;break}
    }
    $p.Refresh()
    $label=[CallLeaderTestWindow]::Window($p.Id,$false)
    Write-Output "Test directory: $test"
    Write-Output "Title: $label"
    if(!$ok){throw 'Release did not report the start screen'}
    if(!(Test-Path -LiteralPath (Join-Path $test 'webview-test-data'))){throw 'No independent web profile'}
    Write-Output 'PASS: extracted native executable, local WebView2 and JavaScript entry point.'
}finally{
    $env:WEBVIEW2_USER_DATA_FOLDER=$previous
    if($p -and !$p.HasExited){
        $null=[CallLeaderTestWindow]::Window($p.Id,$true)
        if(!$p.WaitForExit(6000)){throw "Test window did not close normally, id $($p.Id)"}
    }
}
