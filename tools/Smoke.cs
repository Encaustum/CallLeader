using System;
using Microsoft.Web.WebView2.Core;
using System.Windows.Forms;
using System.IO;
using System.Threading.Tasks;
namespace CallLeader {
    internal sealed partial class Studio {
        bool started;
        void Log(string value){File.AppendAllText(Path.Combine(root,"result.log"),value+"\n");}
        void Fail(Exception ex){
            Log("FAILED  "+ex.ToString());Environment.ExitCode=1;dirty=false;Close();
        }
        async Task Require(CoreWebView2 core,string js,string name){
            string val=await core.ExecuteScriptAsync(js);
            Log(name+"  "+val);if(val!="true")throw new Exception("Check failed: "+name);
        }
        async Task WaitUntil(CoreWebView2 core,string js,string name){
            for(int j=0;j<54;j++){
                if((await core.ExecuteScriptAsync(js))=="true"){Log(name+" true");return;}
                await Task.Delay(130);
            }
            Log(await core.ExecuteScriptAsync("document.body.innerText.slice(-460)"));
            throw new Exception("Time out: "+name);
        }
        async Task CaptureFrame(CoreWebView2 core,string name){
            using(var f=File.Create(Path.Combine(root,name+".png"))){
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            }
        }
        async Task Smoke(CoreWebView2 core,bool success){
            if(started)return;started=true;
            try{
                File.WriteAllText(Path.Combine(root,"result.log"),"Native load "+success.ToString()+"\n");
                if(!success)throw new Exception("Local host mapping unavailable");
                await Task.Delay(1650);
                Log(await core.ExecuteScriptAsync("[document.title,document.body.innerText.slice(0,210),document.querySelector('audio').duration,document.querySelector('audio').readyState]"));
                await CaptureFrame(core,"windows");
                await Require(core,"document.querySelector('#currentAction strong')?.innerText==='准备' && document.querySelector('audio').duration>215 && !document.querySelector('.offline')","view + audio + WebGL");
                await core.ExecuteScriptAsync("document.getElementById('play').click()");
                await Task.Delay(1275);
                await Require(core,"document.querySelector('audio').currentTime>0.56 && !document.querySelector('audio').paused","audio advances");
                await core.ExecuteScriptAsync("document.getElementById('play').click();let seekEl=document.querySelector('#seek');seekEl.value=72;seekEl.dispatchEvent(new Event('input'));");
                await Task.Delay(720);
                Log(await core.ExecuteScriptAsync("[document.querySelector('audio').currentTime,document.getElementById('heyPop').className,document.body.innerText.slice(0,250)]"));
                await Require(core,"document.querySelector('#heyPop').classList.contains('on')","time seek to Hey");
                await CaptureFrame(core,"jump");
                await core.ExecuteScriptAsync("document.getElementById('edit').click()");
                await Task.Delay(380);
                await Require(core,"document.querySelectorAll('.ed-row').length===26","cue editor");
                var path=Path.Combine(root,"native-test.call.json");
                var previous=File.GetLastWriteTimeUtc(path);
                await core.ExecuteScriptAsync("document.getElementById('edExport').click()");
                for(int i=0;i<50 && (!File.Exists(path)||File.GetLastWriteTimeUtc(path)==previous);i++)await Task.Delay(90);
                if(!File.Exists(path) || File.GetLastWriteTimeUtc(path)==previous || !File.ReadAllText(path).Contains("CallLeader/1"))
                    throw new Exception("Native JSON export failed");
                Log("Exported JSON bytes "+new FileInfo(path).Length);
                await core.ExecuteScriptAsync("document.getElementById('edCancel').click()");
                await Task.Delay(100);
                await core.ExecuteScriptAsync("document.getElementById('guide').click()");
                await Task.Delay(280);
                await Require(core,"document.querySelectorAll('[data-action]').length===9","move guide");
                await core.ExecuteScriptAsync("document.getElementById('guideExit').click();document.getElementById('library').click()");
                await Task.Delay(225);
                await Require(core,"document.querySelector('#songs')?.innerText.includes('孤壊牢')","library");
                await core.ExecuteScriptAsync(@"(async()=>{
                    const source=await (await fetch('assets/kokoro.mp3')).blob();
                    const dt=new DataTransfer();
                    dt.items.add(new File([source],'offline-import.mp3',{type:'audio/mpeg',lastModified:200}));
                    dt.items.add(new File(['[00:00.00]QA 本地歌词|测试|abc'],'offline-import.lrc',{type:'text/plain'}));
                    const input=document.querySelector('#files');
                    input.files=dt.files;input.dispatchEvent(new Event('change'));
                })().catch(e=>document.title=e.message)");
                await WaitUntil(core,"document.querySelectorAll('[data-song]').length===7 && !document.querySelector('#importMusic').disabled && document.querySelector('#lyricText').textContent==='QA 本地歌词'","Imported MP3 and companion LRC");
                Log(await core.ExecuteScriptAsync("document.querySelector('#songs').innerText"));
                await core.ExecuteScriptAsync("document.querySelector('[data-song=\"1\"]').click()");
                await WaitUntil(core,"document.querySelector('#audio').currentTime>.35 && !document.querySelector('#audio').paused","New track playback");
                await core.ExecuteScriptAsync("document.querySelector('audio').pause()");
                core.Reload();
                await Task.Delay(600);
                await WaitUntil(core,"document.querySelector('#lyricText')?.textContent==='QA 本地歌词' && document.querySelector('audio').currentSrc.startsWith('blob:') && document.querySelector('audio').readyState>2","New track persists after reload");
                await core.ExecuteScriptAsync("document.getElementById('library').click()");
                await WaitUntil(core,"!!document.querySelector('[data-remove]')","Local copy in test database");
                await core.ExecuteScriptAsync("document.querySelector('[data-remove]').click();document.querySelector('#question .danger').click()");
                await WaitUntil(core,"document.querySelectorAll('[data-song]').length===6 && document.querySelector('audio').currentSrc.endsWith('/assets/kokoro.mp3')","Deleted test copy, sample intact");
                Log("ALL PASSED");
                dirty=false;Close();
            }catch(Exception ex){Fail(ex);}
        }
    }
}
