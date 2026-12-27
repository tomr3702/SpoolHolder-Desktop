using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("Spool Holder")]
[assembly: System.Reflection.AssemblyVersion("1.3.0.0")]

internal static class Program
{
    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            // Ignore inherited WebView2 overrides for this process only.
            foreach (string name in Environment.GetEnvironmentVariables().Keys.Cast<string>())
                if (name.StartsWith("WEBVIEW2_", StringComparison.OrdinalIgnoreCase))
                    Environment.SetEnvironmentVariable(name, null);
            string root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            if (root.Length < 3 || root[1] != ':' || root[2] != '\\' ||
                new DriveInfo(Path.GetPathRoot(root)).DriveType != DriveType.Fixed)
                throw new IOException("Windows Local AppData must be on a local fixed drive.");
            string data = root;
            foreach (string part in new[] { "SpoolHolder", "Desktop" })
            {
                data = Path.Combine(data, part);
                if ((Directory.CreateDirectory(data).Attributes & FileAttributes.ReparsePoint) != 0)
                    throw new IOException("The data directory must not be redirected.");
            }
            // A per-profile lock covers multiple Windows sessions and portable copies.
            using (var guard = new FileStream(Path.Combine(data, "desktop.lock"),
                       FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None))
            using (var form = new Workshop(root, data))
                Application.Run(form);
        }
        catch (IOException ex)
        {
            Error((ex.HResult & 65535) == 32 ? "Spool Holder is already running. Return to its window." : ex.Message);
        }
        catch (Exception ex) { Error("Check the extracted files and local folder permissions.\n" + ex.Message); }
    }

    internal static void Error(string text)
    {
        MessageBox.Show(text, "Spool Holder", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

internal sealed class Workshop : Form
{
    readonly string root, data;
    readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill };
    readonly Label notice = new Label { Text = "Opening Spool Holder...", Dock = DockStyle.Fill,
                                        TextAlign = ContentAlignment.MiddleCenter };
    Process child;
    bool stopping, checking, ready;

    public Workshop(string root, string data)
    {
        this.root = root;
        this.data = data;
        Text = "Spool Holder";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleMode = AutoScaleMode.Dpi;
        Size = new Size(1160, 810);
        MinimumSize = new Size(540, 400);
        Controls.Add(notice);
        Controls.Add(view);
        Shown += Start;
        FormClosing += CheckChanges;
        FormClosed += delegate { Stop(); };
    }

    async Task<string> StartServer(string key)
    {
        string build = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Build");
        string node = Path.Combine(build, "runtime", "node.exe");
        if (!File.Exists(node) || !File.Exists(Path.Combine(build, "server.mjs")))
            throw new IOException("The bundled runtime or application files are missing. Extract the entire ZIP.");
        var start = new ProcessStartInfo(node, "server.mjs --desktop") {
            WorkingDirectory = build, CreateNoWindow = true, UseShellExecute = false,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        foreach (string name in start.EnvironmentVariables.Keys.Cast<string>().ToArray())
            if (name.StartsWith("NODE_", StringComparison.OrdinalIgnoreCase) ||
                name.StartsWith("SPOOL_", StringComparison.OrdinalIgnoreCase))
                start.EnvironmentVariables.Remove(name);
        start.EnvironmentVariables["LOCALAPPDATA"] = root;
        child = Process.Start(start);
        child.BeginErrorReadLine();
        // ASCII bytes only. No session value in arguments, URLs, cookies or logs.
        byte[] line = System.Text.Encoding.ASCII.GetBytes(key + "\n");
        child.StandardInput.BaseStream.Write(line, 0, line.Length);
        child.StandardInput.BaseStream.Flush();
        var output = child.StandardOutput.ReadLineAsync();
        if (await Task.WhenAny(output, Task.Delay(15000)) != output)
            throw new IOException("Timed out opening the local inventory.");
        string result = await output;
        if (result == "ERROR LISTEN") throw new IOException("Cannot bind a local loopback port. Check local network policy.");
        if (result == "ERROR DATA") throw new IOException("Cannot open local inventory. Keep your data and check folder permissions and disk space.");
        ushort port;
        if (result == null || !result.StartsWith("READY ", StringComparison.Ordinal) ||
            !ushort.TryParse(result.Substring(6), out port) || port == 0)
            throw new IOException("The bundled inventory service could not start. Check the extracted files.");
        return "http://127.0.0.1:" + port + "/";
    }

    async void Start(object sender, EventArgs args)
    {
        try
        {
            byte[] bytes = new byte[32];
            using (var random = RandomNumberGenerator.Create()) random.GetBytes(bytes);
            string key = BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant();
            string origin = await StartServer(key);
            if (stopping) return;
            child.SynchronizingObject = this;
            child.Exited += delegate { Fail("The inventory service stopped unexpectedly. Reopen Spool Holder."); };
            child.EnableRaisingEvents = true;
            if (stopping) return;
            if (child.HasExited) throw new IOException("The inventory service stopped.");
            string profile = Path.Combine(data, "WebView2");
            if ((Directory.CreateDirectory(profile).Attributes & FileAttributes.ReparsePoint) != 0)
                throw new IOException("The WebView2 data folder must not be redirected.");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            if (stopping) return;
            var options = env.CreateCoreWebView2ControllerOptions();
            options.IsInPrivateModeEnabled = true;
            await view.EnsureCoreWebView2Async(env, options);
            if (stopping) return;
            view.AllowExternalDrop = false;
            var web = view.CoreWebView2;
            web.Settings.AreDevToolsEnabled = false;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.AreBrowserAcceleratorKeysEnabled = false;
            web.Settings.IsPasswordAutosaveEnabled = false;
            web.Settings.IsGeneralAutofillEnabled = false;
            web.Settings.IsWebMessageEnabled = false;
            web.Settings.AreHostObjectsAllowed = false;
            web.Settings.IsStatusBarEnabled = false;
            web.NewWindowRequested += (s, e) => e.Handled = true;
            web.LaunchingExternalUriScheme += (s, e) => e.Cancel = true;
            web.NavigationStarting += (s, e) => e.Cancel = !e.Uri.StartsWith(origin, StringComparison.Ordinal);
            web.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All,
                                               CoreWebView2WebResourceRequestSourceKinds.All);
            web.WebResourceRequested += (s, e) => {
                if (!stopping && e.Request.Uri.StartsWith(origin, StringComparison.Ordinal))
                    e.Request.Headers.SetHeader("X-Spool-Session", key);
                else
                    e.Response = env.CreateWebResourceResponse(null, 403, "Forbidden", "");
            };
            web.NavigationCompleted += (s, e) => {
                if (ready || stopping) return;
                if (!e.IsSuccess || e.HttpStatusCode != 200) {
                    BeginInvoke(new Action(() => Fail("Could not load the local inventory window.")));
                    return;
                }
                ready = true;
                notice.Hide();
                view.Focus();
            };
            web.ProcessFailed += (s, e) => {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                    e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
                    BeginInvoke(new Action(() => Fail("The WebView2 window stopped. Reopen Spool Holder.")));
            };
            web.Navigate(origin);
        }
        catch (IOException ex) { Fail(ex.Message); }
        catch (Exception ex) { Fail("Check the extracted files and install or update Microsoft Edge WebView2 Evergreen Runtime (x64).\n" + ex.Message); }
    }

    async void CheckChanges(object sender, FormClosingEventArgs e)
    {
        if (stopping || !ready || e.CloseReason != CloseReason.UserClosing) return;
        e.Cancel = true;
        if (checking) return;
        checking = true;
        bool clean = false;
        try {
            var query = view.CoreWebView2.ExecuteScriptAsync("window.spoolHasChanges()");
            if (await Task.WhenAny(query, Task.Delay(2000)) == query) clean = await query == "false";
        } catch (Exception) { }
        if (stopping) return;
        if (clean || MessageBox.Show(this, "Changes may be unsaved. Close anyway?", Text,
                MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes) {
            stopping = true;
            BeginInvoke(new Action(Close));
        }
        checking = false;
    }

    void Fail(string message)
    {
        if (stopping) return;
        stopping = true;
        Stop();
        Program.Error(message);
        Close();
    }

    void Stop()
    {
        stopping = true;
        view.Dispose();
        if (child == null) return;
        using (child)
        {
            try { child.StandardInput.Close(); } catch (IOException) { }
            try {
                if (!child.WaitForExit(5000)) { child.Kill(); child.WaitForExit(2000); }
            } catch (InvalidOperationException) { }
        }
        child = null;
    }
}
