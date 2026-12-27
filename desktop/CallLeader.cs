using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Diagnostics;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;
using System.Threading.Tasks;

[assembly:AssemblyTitle("CallLeader")]
[assembly:AssemblyDescription("CallLeader · 打 Call 练习室")]
[assembly:AssemblyProduct("CallLeader")]
[assembly:AssemblyVersion("1.1.0.0")]
[assembly:AssemblyFileVersion("1.1.0.0")]

namespace CallLeader {
    internal sealed partial class Studio : Form {
        const string Home = "https://callleader.local/";
        readonly string root = AppDomain.CurrentDomain.BaseDirectory;
        readonly WebView2 web;
        bool full, dirty;
        FormWindowState restoreState;
        Rectangle restoreBounds;

        public Studio() {
            Text = "CallLeader · 打 Call 练习室";
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(7,15,33);
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode = AutoScaleMode.None;
            var screen = Screen.PrimaryScreen.WorkingArea;
            float dpi;
            using(var graph=Graphics.FromHwnd(IntPtr.Zero))dpi=graph.DpiX/96f;
            var factor = Math.Min(screen.Width/1500.0, screen.Height/940.0);
            var border = SizeFromClientSize(Size.Empty);
            var available = new Size(Math.Max(320,screen.Width-border.Width),Math.Max(280,screen.Height-border.Height));
            ClientSize = new Size(Math.Min(available.Width,(int)Math.Min(Math.Max(942*dpi,1320*factor),1740*dpi)),
                                  Math.Min(available.Height,(int)Math.Min(Math.Max(586*dpi,798*factor),1070*dpi)));
            MinimumSize = SizeFromClientSize(new Size(Math.Min(available.Width,(int)(784*dpi)),Math.Min(available.Height,(int)(495*dpi))));
            var splash=new Label {Text="CallLeader", Font=new Font("Segoe UI",26,FontStyle.Bold|FontStyle.Italic),
                Dock=DockStyle.Fill, ForeColor=Color.FromArgb(98,241,236), TextAlign=ContentAlignment.MiddleCenter};
            Controls.Add(splash);
            web = new WebView2 { Dock=DockStyle.Fill, DefaultBackgroundColor=BackColor };
            Controls.Add(web);web.BringToFront();
#if SMOKE
            ShowInTaskbar=false;Opacity=0.02;
            ClientSize=new Size(1400,850);
#endif
            Shown += async (s,e)=>await Start();
            FormClosing += (s,e)=>{
                if (dirty && e.CloseReason==CloseReason.UserClosing &&
                    MessageBox.Show(this,"Call 本还有未保存的修改。确认退出并放弃修改？","CallLeader",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2)!=DialogResult.Yes)
                    e.Cancel=true;
            };
        }
        async Task Start() {
            try {
#if SMOKE
                string folder=Path.GetFullPath(Path.Combine(root,@"..\..\CallLeader\app"));
                string profile=Path.Combine(root,"TestData",Guid.NewGuid().ToString("N"));
#else
                string folder=Path.Combine(root,"app");
                string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "CallLeader","Profile");
#endif
                if(!File.Exists(Path.Combine(folder,"index.html")))throw new FileNotFoundException("请将整个 CallLeader 文件夹解压到一起。");
                var env=await CoreWebView2Environment.CreateAsync(null,profile);
                if(IsDisposed)return;
                await web.EnsureCoreWebView2Async(env);
                var core=web.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping("callleader.local",folder,CoreWebView2HostResourceAccessKind.Deny);
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.IsStatusBarEnabled=false;
                core.Settings.IsZoomControlEnabled=false;
                core.Settings.IsPinchZoomEnabled=false;
                core.Settings.IsSwipeNavigationEnabled=false;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.IsGeneralAutofillEnabled=false;
                core.Settings.IsPasswordAutosaveEnabled=false;
                core.Settings.AreDevToolsEnabled=false;
                core.NavigationStarting += (s,e)=>{
                    if(!e.Uri.StartsWith(Home,StringComparison.OrdinalIgnoreCase))e.Cancel=true;
                };
                core.NewWindowRequested += (s,e)=>{
                    e.Handled=true;
                    const string guide="https://www.bilibili.com/video/BV1kHDXB1E5v?p=";
                    int page;
                    if(e.IsUserInitiated && e.Uri.StartsWith(guide,StringComparison.Ordinal)
                        && int.TryParse(e.Uri.Substring(guide.Length),out page) && page>=1 && page<=39
                        && e.Uri==guide+page) {
                        try { Process.Start(new ProcessStartInfo(e.Uri){UseShellExecute=true}); } catch {}
                    }
                };
                core.PermissionRequested += (s,e)=>e.State=CoreWebView2PermissionState.Deny;
                core.DownloadStarting += SaveChart;
                core.DocumentTitleChanged+=(s,e)=>{Text=core.DocumentTitle;};
                core.WebMessageReceived+=(s,e)=>{
                    if(!e.Source.StartsWith(Home,StringComparison.OrdinalIgnoreCase))return;
                    string msg;try{msg=e.TryGetWebMessageAsString();}catch{return;}
                    if(msg=="toggle-fullscreen")ToggleFull();
                    if(msg=="dirty")dirty=true;
                    if(msg=="clean")dirty=false;
                };
#if SMOKE
                core.IsMuted=true;
                core.NavigationCompleted += async (s,e)=>await Smoke(core,e.IsSuccess);
#endif
                core.Navigate(Home+"index.html");web.Focus();
            }catch(Exception err) {
#if SMOKE
                Fail(err);
#else
                var html=Path.Combine(root,@"app\index.html");
                if(File.Exists(html)){
                    if(MessageBox.Show("桌面视图无法启动。是否使用默认浏览器打开离线版？\n"+err.Message,
                        "CallLeader", MessageBoxButtons.YesNo,MessageBoxIcon.Warning)==DialogResult.Yes)
                        Process.Start(new ProcessStartInfo(html){UseShellExecute=true});
                }else MessageBox.Show(err.Message,"CallLeader",MessageBoxButtons.OK,MessageBoxIcon.Warning);
                Close();
#endif
            }
        }
        void SaveChart(object sender, CoreWebView2DownloadStartingEventArgs e){
            e.Handled=true;
            string name=Path.GetFileName(e.ResultFilePath);
            if (String.IsNullOrEmpty(name) || !name.EndsWith(".json",StringComparison.OrdinalIgnoreCase)
                || !e.DownloadOperation.Uri.StartsWith("blob:https://callleader.local/",StringComparison.OrdinalIgnoreCase)){
                e.Cancel=true;return;
            }
            var defer=e.GetDeferral();
            // Never enter a second message loop inside a WebView2 callback.
            BeginInvoke((Action)(()=>{
                try{
#if SMOKE
                    e.ResultFilePath=Path.Combine(root,"native-test.call.json");
#else
                    using(var save=new SaveFileDialog()){
                        save.Title="另存 Call 本";save.Filter="CallLeader JSON|*.json";save.FileName=name;
                        save.DefaultExt="json";save.RestoreDirectory=true;
                        if(save.ShowDialog(this)==DialogResult.OK)e.ResultFilePath=save.FileName;
                        else e.Cancel=true;
                    }
#endif
                }catch(Exception err){
                    e.Cancel=true;
#if SMOKE
                    Log("Export failure "+err.Message);
#else
                    MessageBox.Show(this,err.Message,"无法保存 Call 本",MessageBoxButtons.OK,MessageBoxIcon.Warning);
#endif
                }finally{defer.Complete();}
            }));
        }
        void ToggleFull(){
            if(!full){
                restoreState=WindowState;
                restoreBounds=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
                var monitor=Screen.FromControl(this);
                WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=monitor.Bounds;
            }else{
                FormBorderStyle=FormBorderStyle.Sizable;Bounds=restoreBounds;WindowState=restoreState;
            }
            full=!full;web.CoreWebView2.PostWebMessageAsString(full?"fullscreen":"windowed");
        }
        [STAThread]
        static int Main(){
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using(var w=new Studio())Application.Run(w);
            return Environment.ExitCode;
        }
    }
}
