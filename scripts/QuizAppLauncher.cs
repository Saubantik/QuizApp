using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using Microsoft.Win32;
using Path = System.IO.Path;

namespace QuizApp.Launcher
{
    public static class NativeMethods
    {
        public const int ATTACH_PARENT_PROCESS = -1;
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1 = 19;
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
        public const int SW_RESTORE = 9;

        [DllImport("kernel32.dll", SetLastError = true)]
        public static extern bool AttachConsole(int dwProcessId);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        public static void BringExistingWindowToFront(string windowTitle)
        {
            try
            {
                IntPtr hwnd = FindWindow(null, windowTitle);
                if (hwnd != IntPtr.Zero)
                {
                    ShowWindow(hwnd, SW_RESTORE);
                    SetForegroundWindow(hwnd);
                }
            }
            catch
            {
                // Ignore window activation errors
            }
        }

        public static void EnableDarkTitleBar(Window window)
        {
            try
            {
                IntPtr hwnd = new WindowInteropHelper(window).Handle;
                if (hwnd == IntPtr.Zero) return;
                int dark = 1;
                if (DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int)) != 0)
                {
                    DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1, ref dark, sizeof(int));
                }
            }
            catch
            {
                // Ignore on older Windows versions that do not support dark title bars
            }
        }
    }

    public enum PrereqState
    {
        Checking,
        Ready,
        Standby,
        Missing,
        Installing,
        Error
    }

    public class PrereqSnapshot
    {
        public bool NodeReady;
        public string NodeVersion;
        public string NodeExePath;

        public bool DockerInstalled;
        public bool DockerRunning;
        public string DockerVersion;
        public string DockerDesktopExe;

        public bool WingetAvailable;
        public bool PackagesReady;
        public bool PrismaReady;
        public bool EnvReady;
        public bool DbSeeded;
        public bool BuildReady;

        public bool WebRunning;
        public int DbLatencyMs = -1;
        public bool RealtimeRunning;

        public bool HasMissingCore
        {
            get { return !NodeReady || !DockerInstalled; }
        }

        public bool NeedsProjectSetup
        {
            get { return !PackagesReady || !PrismaReady || !EnvReady || !DbSeeded || !BuildReady; }
        }
    }

    public class ReleaseCheckInfo
    {
        public bool Ok;
        public string CurrentVersion = "1.3.0";
        public string LatestVersion = "1.3.0";
        public string TagName = "v1.3.0";
        public bool UpdateAvailable;
        public string ReleaseUrl = "https://github.com/Saubantik/QuizApp/releases";
        public string LauncherExeAssetUrl;
        public string SetupExeAssetUrl;
        public string ErrorMessage;
    }

    public static class EnvironmentHelper
    {
        public const string DefaultAppVersion = "1.3.0";
        public const string LatestReleaseApiUrl = "https://api.github.com/repos/Saubantik/QuizApp/releases/latest";
        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromMilliseconds(1800) };
        private static readonly HttpClient GitHubHttp = CreateGitHubHttpClient();

        private static HttpClient CreateGitHubHttpClient()
        {
            try { ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12; } catch { }
            HttpClient c = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
            c.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-ControlCenter/" + DefaultAppVersion);
            c.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/vnd.github+json");
            return c;
        }

        public static string GetLocalVersion(string rootDir)
        {
            try
            {
                string verFile = Path.Combine(rootDir, ".quizapp-version");
                if (File.Exists(verFile))
                {
                    string v = File.ReadAllText(verFile, Encoding.UTF8).Trim().TrimStart('v', 'V');
                    if (!string.IsNullOrWhiteSpace(v)) return v;
                }
            }
            catch { }
            try
            {
                string pkgPath = Path.Combine(rootDir, "package.json");
                if (File.Exists(pkgPath))
                {
                    Match m = Regex.Match(File.ReadAllText(pkgPath, Encoding.UTF8), "\"version\"\\s*:\\s*\"([^\"]+)\"");
                    if (m.Success) return m.Groups[1].Value.Trim().TrimStart('v', 'V');
                }
            }
            catch { }
            return DefaultAppVersion;
        }

        public static int CompareSemver(string a, string b)
        {
            int[] pa = ParseSemver(a);
            int[] pb = ParseSemver(b);
            for (int i = 0; i < 3; i++)
            {
                if (pa[i] != pb[i]) return pa[i] > pb[i] ? 1 : -1;
            }
            return 0;
        }

        private static int[] ParseSemver(string raw)
        {
            int[] parts = new int[3];
            if (string.IsNullOrWhiteSpace(raw)) return parts;
            string clean = raw.Trim().TrimStart('v', 'V');
            int dash = clean.IndexOf('-');
            if (dash >= 0) clean = clean.Substring(0, dash);
            string[] segs = clean.Split('.');
            for (int i = 0; i < 3 && i < segs.Length; i++)
            {
                int n;
                if (int.TryParse(segs[i], out n)) parts[i] = n;
            }
            return parts;
        }

        public static async Task<ReleaseCheckInfo> CheckLatestReleaseAsync(string rootDir)
        {
            ReleaseCheckInfo info = new ReleaseCheckInfo();
            info.CurrentVersion = GetLocalVersion(rootDir);
            info.LatestVersion = info.CurrentVersion;
            info.TagName = "v" + info.CurrentVersion;
            try
            {
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                using (HttpResponseMessage res = await GitHubHttp.GetAsync(LatestReleaseApiUrl))
                {
                    if (!res.IsSuccessStatusCode)
                    {
                        info.ErrorMessage = "HTTP " + (int)res.StatusCode;
                        return info;
                    }
                    string body = await res.Content.ReadAsStringAsync();
                    Match tagM = Regex.Match(body, "\"tag_name\"\\s*:\\s*\"([^\"]+)\"");
                    Match urlM = Regex.Match(body, "\"html_url\"\\s*:\\s*\"(https://github\\.com/Saubantik/QuizApp/releases/tag/[^\"]+)\"");
                    if (tagM.Success)
                    {
                        info.TagName = tagM.Groups[1].Value.Trim();
                        info.LatestVersion = info.TagName.TrimStart('v', 'V');
                    }
                    if (urlM.Success) info.ReleaseUrl = urlM.Groups[1].Value.Trim();

                    Match exeM = Regex.Match(body, "\"browser_download_url\"\\s*:\\s*\"(https://[^\"]+/QuizApp\\.exe)\"");
                    if (exeM.Success) info.LauncherExeAssetUrl = exeM.Groups[1].Value.Trim();

                    Match setupM = Regex.Match(body, "\"browser_download_url\"\\s*:\\s*\"(https://[^\"]+/QuizApp-Setup\\.exe)\"");
                    if (setupM.Success) info.SetupExeAssetUrl = setupM.Groups[1].Value.Trim();

                    info.UpdateAvailable = CompareSemver(info.LatestVersion, info.CurrentVersion) > 0;
                    info.Ok = true;
                    return info;
                }
            }
            catch (Exception ex)
            {
                info.ErrorMessage = ex.Message;
                return info;
            }
        }

        public static async Task<bool> DownloadFileAsync(string url, string destinationPath)
        {
            try
            {
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                using (HttpClient dl = new HttpClient { Timeout = TimeSpan.FromMinutes(3) })
                {
                    dl.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-ControlCenter/" + DefaultAppVersion);
                    byte[] bytes = await dl.GetByteArrayAsync(url);
                    if (bytes == null || bytes.Length < 4096) return false;
                    File.WriteAllBytes(destinationPath, bytes);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        public static void RefreshProcessPath()
        {
            try
            {
                string currentPath = Environment.GetEnvironmentVariable("PATH") ?? "";
                string machinePath = Environment.GetEnvironmentVariable("PATH", EnvironmentVariableTarget.Machine) ?? "";
                string userPath = Environment.GetEnvironmentVariable("PATH", EnvironmentVariableTarget.User) ?? "";
                string extra = @"C:\Program Files\nodejs;C:\Program Files\Docker\Docker\resources\bin";
                string combined = extra + ";" + userPath + ";" + machinePath + ";" + currentPath;
                Environment.SetEnvironmentVariable("PATH", combined, EnvironmentVariableTarget.Process);
            }
            catch
            {
                // Ignore registry read failure
            }
        }

        public static string FindExecutable(string exeName, string[] fallbackPaths)
        {
            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            string[] dirs = pathEnv.Split(new char[] { ';' }, StringSplitOptions.RemoveEmptyEntries);
            for (int i = 0; i < dirs.Length; i++)
            {
                try
                {
                    string candidate = Path.Combine(dirs[i].Trim(), exeName);
                    if (File.Exists(candidate)) return candidate;
                }
                catch
                {
                    // Skip invalid PATH entry
                }
            }

            if (fallbackPaths != null)
            {
                for (int i = 0; i < fallbackPaths.Length; i++)
                {
                    try
                    {
                        string expanded = Environment.ExpandEnvironmentVariables(fallbackPaths[i]);
                        if (File.Exists(expanded)) return expanded;
                    }
                    catch
                    {
                        // Ignore
                    }
                }
            }
            return null;
        }

        public static string FindNodeExe()
        {
            return FindExecutable("node.exe", new string[]
            {
                @"C:\Program Files\nodejs\node.exe",
                @"%LOCALAPPDATA%\Programs\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe"
            });
        }

        public static string FindNpmCmd()
        {
            return FindExecutable("npm.cmd", new string[]
            {
                @"C:\Program Files\nodejs\npm.cmd",
                @"%LOCALAPPDATA%\Programs\nodejs\npm.cmd"
            });
        }

        public static string FindDockerExe()
        {
            return FindExecutable("docker.exe", new string[]
            {
                @"C:\Program Files\Docker\Docker\resources\bin\docker.exe"
            });
        }

        public static string FindDockerDesktopExe()
        {
            string[] candidates = new string[]
            {
                @"%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe",
                @"C:\Program Files\Docker\Docker\Docker Desktop.exe"
            };
            for (int i = 0; i < candidates.Length; i++)
            {
                string expanded = Environment.ExpandEnvironmentVariables(candidates[i]);
                if (File.Exists(expanded)) return expanded;
            }
            return null;
        }

        public static bool IsDockerDesktopRegistered()
        {
            string[] subKeys = new string[]
            {
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Docker Desktop",
                @"SOFTWARE\Docker Inc.\Docker Desktop"
            };
            RegistryHive[] hives = new RegistryHive[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser };
            for (int h = 0; h < hives.Length; h++)
            {
                try
                {
                    using (RegistryKey baseKey = RegistryKey.OpenBaseKey(hives[h], RegistryView.Registry64))
                    {
                        for (int k = 0; k < subKeys.Length; k++)
                        {
                            using (RegistryKey sub = baseKey.OpenSubKey(subKeys[k]))
                            {
                                if (sub != null) return true;
                            }
                        }
                    }
                }
                catch { }
            }
            return false;
        }

        public static async Task<int> InstallDockerDesktopElevatedAsync(Action<double, string> onProgress, Action<string> onLog)
        {
            string arch = (Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? "").ToUpperInvariant();
            string url = arch.Contains("ARM64")
                ? "https://desktop.docker.com/win/main/arm64/Docker%20Desktop%20Installer.exe"
                : "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe";
            string tempInstaller = Path.Combine(Path.GetTempPath(), "DockerDesktopInstaller.exe");

            try
            {
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                if (onLog != null) onLog("Downloading official Docker Desktop Installer (requires Administrator approval)...");
                if (onProgress != null) onProgress(5, "Downloading official Docker Desktop Installer...");

                using (HttpClient dl = new HttpClient { Timeout = TimeSpan.FromMinutes(15) })
                {
                    dl.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-ControlCenter/" + DefaultAppVersion);
                    using (HttpResponseMessage res = await dl.GetAsync(url, HttpCompletionOption.ResponseHeadersRead))
                    {
                        res.EnsureSuccessStatusCode();
                        long totalBytes = res.Content.Headers.ContentLength ?? -1;
                        long readBytes = 0;
                        int lastPct = -1;
                        byte[] buffer = new byte[65536];
                        using (Stream netStream = await res.Content.ReadAsStreamAsync())
                        using (FileStream fs = File.Create(tempInstaller))
                        {
                            int n;
                            while ((n = await netStream.ReadAsync(buffer, 0, buffer.Length)) > 0)
                            {
                                await fs.WriteAsync(buffer, 0, n);
                                readBytes += n;
                                if (totalBytes > 0)
                                {
                                    int pct = (int)((readBytes * 100L) / totalBytes);
                                    if (pct != lastPct)
                                    {
                                        lastPct = pct;
                                        double mbRead = readBytes / (1024.0 * 1024.0);
                                        double mbTotal = totalBytes / (1024.0 * 1024.0);
                                        if (onProgress != null)
                                        {
                                            onProgress(pct, string.Format("Downloading Docker Desktop... {0}% ({1:F0} / {2:F0} MB)", pct, mbRead, mbTotal));
                                        }
                                        if (pct > 0 && pct % 25 == 0 && onLog != null)
                                        {
                                            onLog(string.Format("Docker Desktop download: {0}% ({1:F0} / {2:F0} MB)", pct, mbRead, mbTotal));
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (onLog != null) onLog("Download complete. Requesting Administrator permission (UAC) to install Docker Desktop...");
                if (onProgress != null) onProgress(100, "Approve Windows Administrator prompt to install Docker Desktop...");

                return await Task.Run(delegate()
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = tempInstaller,
                            Arguments = "install --accept-license",
                            UseShellExecute = true,
                            Verb = "runas"
                        };
                        using (Process p = Process.Start(psi))
                        {
                            if (p == null) return -1;
                            p.WaitForExit();
                            return p.ExitCode;
                        }
                    }
                    catch (System.ComponentModel.Win32Exception wex)
                    {
                        if (wex.NativeErrorCode == 1223)
                        {
                            if (onLog != null) onLog("[WARN] Administrator elevation (UAC) was cancelled by user.");
                            return -1223;
                        }
                        if (onLog != null) onLog("[ERROR] Unable to start Docker installer: " + wex.Message);
                        return -1;
                    }
                });
            }
            catch (Exception ex)
            {
                if (onLog != null) onLog("[ERROR] Docker Desktop download/install failed: " + ex.Message);
                return -1;
            }
        }

        public static string FindWingetExe()
        {
            return FindExecutable("winget.exe", new string[]
            {
                @"%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe"
            });
        }

        public static string RunQuickCapture(string fileName, string arguments, string workingDir, int timeoutMs, out int exitCode)
        {
            exitCode = -1;
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = fileName;
                psi.Arguments = arguments;
                psi.WorkingDirectory = workingDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;

                using (Process p = Process.Start(psi))
                {
                    if (p == null) return "";
                    StringBuilder sb = new StringBuilder();
                    p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (e.Data != null) sb.AppendLine(e.Data);
                    };
                    p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (e.Data != null) sb.AppendLine(e.Data);
                    };
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    if (!p.WaitForExit(timeoutMs))
                    {
                        try { p.Kill(); } catch { }
                        return "";
                    }
                    p.WaitForExit();
                    exitCode = p.ExitCode;
                    return sb.ToString().Trim();
                }
            }
            catch
            {
                return "";
            }
        }

        public static async Task<int> RunStreamingAsync(
            string fileName,
            string arguments,
            string workingDir,
            Action<string> onLine,
            Dictionary<string, string> extraEnv)
        {
            return await Task.Run(delegate()
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = fileName;
                psi.Arguments = arguments;
                psi.WorkingDirectory = workingDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                psi.StandardOutputEncoding = Encoding.UTF8;
                psi.StandardErrorEncoding = Encoding.UTF8;

                if (extraEnv != null)
                {
                    foreach (KeyValuePair<string, string> kv in extraEnv)
                    {
                        psi.EnvironmentVariables[kv.Key] = kv.Value;
                    }
                }

                using (Process p = Process.Start(psi))
                {
                    if (p == null) return 1;
                    p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (!string.IsNullOrWhiteSpace(e.Data) && onLine != null) onLine(e.Data);
                    };
                    p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (!string.IsNullOrWhiteSpace(e.Data) && onLine != null) onLine(e.Data);
                    };
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    while (!p.WaitForExit(250))
                    {
                        // Wait strictly for child process termination (never block forever on grandchild handles)
                    }
                    Thread.Sleep(150);
                    try { p.CancelOutputRead(); } catch { }
                    try { p.CancelErrorRead(); } catch { }
                    return p.ExitCode;
                }
            });
        }

        public static async Task<bool> CheckHttpHealthyAsync(string url)
        {
            try
            {
                using (HttpResponseMessage res = await Http.GetAsync(url))
                {
                    return res.IsSuccessStatusCode;
                }
            }
            catch
            {
                return false;
            }
        }

        public static async Task<string> FetchHttpBodyAsync(string url)
        {
            try
            {
                using (HttpResponseMessage res = await Http.GetAsync(url))
                {
                    string body = await res.Content.ReadAsStringAsync();
                    return body;
                }
            }
            catch
            {
                return null;
            }
        }

        public static async Task<PrereqSnapshot> InspectEnvironmentAsync(string rootDir)
        {
            PrereqSnapshot snap = new PrereqSnapshot();

            Task<string> webHealthTask = FetchHttpBodyAsync("http://localhost:3000/api/health");
            Task<bool> rtTask = CheckHttpHealthyAsync("http://localhost:4001/health");

            await Task.Run(delegate()
            {
                // 1. Winget
                snap.WingetAvailable = FindWingetExe() != null;

                // 2. Node.js
                string nodeExe = FindNodeExe();
                snap.NodeExePath = nodeExe;
                if (nodeExe != null)
                {
                    int code;
                    string verOut = RunQuickCapture(nodeExe, "-v", rootDir, 3000, out code);
                    if (code == 0 && !string.IsNullOrWhiteSpace(verOut))
                    {
                        snap.NodeVersion = verOut.Trim();
                        Match m = Regex.Match(snap.NodeVersion, @"v?(\d+)\.");
                        int major;
                        if (m.Success && int.TryParse(m.Groups[1].Value, out major) && major >= 20)
                        {
                            snap.NodeReady = true;
                        }
                    }
                }

                // 3. Docker Desktop (require live engine OR valid Windows registry registration — never trust orphaned leftover binaries)
                string dockerExe = FindDockerExe();
                string dockerDesktop = FindDockerDesktopExe();
                snap.DockerDesktopExe = dockerDesktop;

                if (dockerExe != null)
                {
                    int dCode;
                    string dVer = RunQuickCapture(dockerExe, "info --format \"{{.ServerVersion}}\"", rootDir, 3500, out dCode);
                    if (dCode == 0 && !string.IsNullOrWhiteSpace(dVer))
                    {
                        snap.DockerRunning = true;
                        snap.DockerVersion = dVer.Split('\n')[0].Trim();
                    }
                }

                bool registered = IsDockerDesktopRegistered();
                snap.DockerInstalled = snap.DockerRunning || (dockerDesktop != null && registered);

                // 4. Local Project Files
                snap.PackagesReady = Directory.Exists(Path.Combine(rootDir, "node_modules"));
                snap.PrismaReady = Directory.Exists(Path.Combine(rootDir, Path.Combine("node_modules", ".prisma")));
                snap.EnvReady = File.Exists(Path.Combine(rootDir, ".env"));
                snap.DbSeeded = File.Exists(Path.Combine(rootDir, ".quizapp-initialized"));
                snap.BuildReady = File.Exists(Path.Combine(rootDir, Path.Combine(".next", "BUILD_ID")));
            });

            string webHealthBody = await webHealthTask;
            snap.WebRunning = !string.IsNullOrEmpty(webHealthBody) && webHealthBody.IndexOf("\"ok\":true", StringComparison.OrdinalIgnoreCase) >= 0;
            if (snap.WebRunning)
            {
                Match lm = Regex.Match(webHealthBody, "\"latencyMs\"\\s*:\\s*(\\d+)");
                int ms;
                if (lm.Success && int.TryParse(lm.Groups[1].Value, out ms))
                {
                    snap.DbLatencyMs = ms;
                }
            }
            snap.RealtimeRunning = await rtTask;
            return snap;
        }
    }

    public static class UiTheme
    {
        public static readonly SolidColorBrush BgCanvas = BrushFrom("#0B1120");
        public static readonly SolidColorBrush BgHeader = BrushFrom("#0F172A");
        public static readonly SolidColorBrush BgCard = BrushFrom("#111827");
        public static readonly SolidColorBrush BgInput = BrushFrom("#0D1526");
        public static readonly SolidColorBrush BgTerminal = BrushFrom("#070B14");
        public static readonly SolidColorBrush BorderSubtle = BrushFrom("#1F2937");
        public static readonly SolidColorBrush BorderFocus = BrushFrom("#3B82F6");

        public static readonly SolidColorBrush TextPrimary = BrushFrom("#F8FAFC");
        public static readonly SolidColorBrush TextSecondary = BrushFrom("#94A3B8");
        public static readonly SolidColorBrush TextMuted = BrushFrom("#64748B");

        public static readonly SolidColorBrush AccentBlue = BrushFrom("#2563EB");
        public static readonly SolidColorBrush AccentBlueHover = BrushFrom("#3B82F6");
        public static readonly SolidColorBrush AccentGreen = BrushFrom("#059669");
        public static readonly SolidColorBrush AccentGreenHover = BrushFrom("#10B981");
        public static readonly SolidColorBrush AccentRedBg = BrushFrom("#3F151D");
        public static readonly SolidColorBrush AccentRedBorder = BrushFrom("#7F1D1D");
        public static readonly SolidColorBrush AccentRedText = BrushFrom("#FCA5A5");

        public static readonly SolidColorBrush PillGreenBg = BrushFrom("#064E3B");
        public static readonly SolidColorBrush PillGreenText = BrushFrom("#6EE7B7");
        public static readonly SolidColorBrush PillAmberBg = BrushFrom("#451A03");
        public static readonly SolidColorBrush PillAmberText = BrushFrom("#FCD34D");
        public static readonly SolidColorBrush PillBlueBg = BrushFrom("#172554");
        public static readonly SolidColorBrush PillBlueText = BrushFrom("#93C5FD");
        public static readonly SolidColorBrush PillRedBg = BrushFrom("#450A0A");
        public static readonly SolidColorBrush PillRedText = BrushFrom("#FCA5A5");
        public static readonly SolidColorBrush PillGrayBg = BrushFrom("#1E293B");
        public static readonly SolidColorBrush PillGrayText = BrushFrom("#94A3B8");

        public static SolidColorBrush BrushFrom(string hex)
        {
            SolidColorBrush b = (SolidColorBrush)(new BrushConverter().ConvertFrom(hex));
            b.Freeze();
            return b;
        }

        public static Button CreateStyledButton(string text, SolidColorBrush bg, SolidColorBrush hoverBg, SolidColorBrush fg, SolidColorBrush borderBrush, double height, double fontSize, FontWeight weight)
        {
            Button btn = new Button();
            btn.Content = text;
            btn.Height = height;
            btn.FontSize = fontSize;
            btn.FontWeight = weight;
            btn.FontFamily = new FontFamily("Segoe UI");
            btn.Foreground = fg;
            btn.Background = bg;
            btn.BorderBrush = borderBrush ?? Brushes.Transparent;
            btn.BorderThickness = new Thickness(borderBrush != null ? 1 : 0);
            btn.Padding = new Thickness(14, 0, 14, 0);
            btn.Cursor = Cursors.Hand;

            ControlTemplate tpl = new ControlTemplate(typeof(Button));
            FrameworkElementFactory border = new FrameworkElementFactory(typeof(Border));
            border.Name = "BtnBorder";
            border.SetValue(Border.CornerRadiusProperty, new CornerRadius(8));
            border.SetValue(Border.BackgroundProperty, new TemplateBindingExtension(Button.BackgroundProperty));
            border.SetValue(Border.BorderBrushProperty, new TemplateBindingExtension(Button.BorderBrushProperty));
            border.SetValue(Border.BorderThicknessProperty, new TemplateBindingExtension(Button.BorderThicknessProperty));

            FrameworkElementFactory innerGrid = new FrameworkElementFactory(typeof(Grid));

            FrameworkElementFactory hoverOverlay = new FrameworkElementFactory(typeof(Border));
            hoverOverlay.Name = "HoverOverlay";
            hoverOverlay.SetValue(Border.CornerRadiusProperty, new CornerRadius(7));
            hoverOverlay.SetValue(Border.BackgroundProperty, BrushFrom("#1FFFFFFF"));
            hoverOverlay.SetValue(UIElement.OpacityProperty, 0.0);
            innerGrid.AppendChild(hoverOverlay);

            FrameworkElementFactory cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(FrameworkElement.MarginProperty, new TemplateBindingExtension(Button.PaddingProperty));
            cp.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            innerGrid.AppendChild(cp);

            border.AppendChild(innerGrid);
            tpl.VisualTree = border;

            Trigger hover = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            hover.Setters.Add(new Setter(UIElement.OpacityProperty, 1.0, "HoverOverlay"));
            tpl.Triggers.Add(hover);

            Trigger disabled = new Trigger { Property = UIElement.IsEnabledProperty, Value = false };
            disabled.Setters.Add(new Setter(UIElement.OpacityProperty, 0.45, "BtnBorder"));
            tpl.Triggers.Add(disabled);

            btn.Template = tpl;
            return btn;
        }

        public static TextBox CreateDarkInput(string placeholderText)
        {
            TextBox tb = new TextBox();
            tb.Height = 36;
            tb.FontSize = 13;
            tb.FontFamily = new FontFamily("Segoe UI");
            tb.Foreground = TextPrimary;
            tb.CaretBrush = TextPrimary;
            tb.Background = BgInput;
            tb.BorderBrush = BorderSubtle;
            tb.BorderThickness = new Thickness(1);
            tb.Padding = new Thickness(10, 7, 10, 7);
            tb.VerticalContentAlignment = VerticalAlignment.Center;
            tb.ToolTip = placeholderText;
            return tb;
        }

        public static PasswordBox CreateDarkPasswordInput()
        {
            PasswordBox pb = new PasswordBox();
            pb.Height = 36;
            pb.FontSize = 13;
            pb.FontFamily = new FontFamily("Segoe UI");
            pb.Foreground = TextPrimary;
            pb.CaretBrush = TextPrimary;
            pb.Background = BgInput;
            pb.BorderBrush = BorderSubtle;
            pb.BorderThickness = new Thickness(1);
            pb.Padding = new Thickness(10, 7, 10, 7);
            pb.VerticalContentAlignment = VerticalAlignment.Center;
            return pb;
        }
    }

    public class PrereqRowView
    {
        public Border Container;
        public Ellipse Dot;
        public TextBlock TitleText;
        public TextBlock DetailText;
        public Border BadgeBorder;
        public TextBlock BadgeText;

        public PrereqRowView(string title, string initialDetail)
        {
            Container = new Border();
            Container.Padding = new Thickness(10, 5.5, 10, 5.5);
            Container.CornerRadius = new CornerRadius(8);
            Container.Background = UiTheme.BrushFrom("#0E1627");
            Container.Margin = new Thickness(0, 0, 0, 5);

            Grid grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(18) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            Dot = new Ellipse { Width = 8, Height = 8, Fill = UiTheme.PillGrayText, VerticalAlignment = VerticalAlignment.Center };
            Grid.SetColumn(Dot, 0);
            grid.Children.Add(Dot);

            StackPanel textCol = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(2, 0, 8, 0) };
            TitleText = new TextBlock
            {
                Text = title,
                FontSize = 12.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextPrimary,
                FontFamily = new FontFamily("Segoe UI")
            };
            DetailText = new TextBlock
            {
                Text = initialDetail,
                FontSize = 11,
                Foreground = UiTheme.TextSecondary,
                FontFamily = new FontFamily("Segoe UI"),
                TextTrimming = TextTrimming.CharacterEllipsis
            };
            textCol.Children.Add(TitleText);
            textCol.Children.Add(DetailText);
            Grid.SetColumn(textCol, 1);
            grid.Children.Add(textCol);

            BadgeBorder = new Border
            {
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(9, 3, 9, 3),
                VerticalAlignment = VerticalAlignment.Center,
                Background = UiTheme.PillGrayBg
            };
            BadgeText = new TextBlock
            {
                Text = "Checking",
                FontSize = 10.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.PillGrayText,
                FontFamily = new FontFamily("Segoe UI")
            };
            BadgeBorder.Child = BadgeText;
            Grid.SetColumn(BadgeBorder, 2);
            grid.Children.Add(BadgeBorder);

            Container.Child = grid;
        }

        public void Update(PrereqState state, string badgeLabel, string detail)
        {
            DetailText.Text = detail;
            BadgeText.Text = badgeLabel;

            switch (state)
            {
                case PrereqState.Ready:
                    Dot.Fill = UiTheme.PillGreenText;
                    BadgeBorder.Background = UiTheme.PillGreenBg;
                    BadgeText.Foreground = UiTheme.PillGreenText;
                    break;
                case PrereqState.Standby:
                    Dot.Fill = UiTheme.PillBlueText;
                    BadgeBorder.Background = UiTheme.PillBlueBg;
                    BadgeText.Foreground = UiTheme.PillBlueText;
                    break;
                case PrereqState.Installing:
                    Dot.Fill = UiTheme.PillBlueText;
                    BadgeBorder.Background = UiTheme.PillBlueBg;
                    BadgeText.Foreground = UiTheme.PillBlueText;
                    break;
                case PrereqState.Missing:
                    Dot.Fill = UiTheme.PillAmberText;
                    BadgeBorder.Background = UiTheme.PillAmberBg;
                    BadgeText.Foreground = UiTheme.PillAmberText;
                    break;
                case PrereqState.Error:
                    Dot.Fill = UiTheme.PillRedText;
                    BadgeBorder.Background = UiTheme.PillRedBg;
                    BadgeText.Foreground = UiTheme.PillRedText;
                    break;
                default:
                    Dot.Fill = UiTheme.PillGrayText;
                    BadgeBorder.Background = UiTheme.PillGrayBg;
                    BadgeText.Foreground = UiTheme.PillGrayText;
                    break;
            }
        }
    }

    public class ServiceRowView
    {
        public Grid Container;
        public Ellipse Dot;
        public TextBlock StatusText;

        public ServiceRowView(string label, string portHint)
        {
            Container = new Grid { Margin = new Thickness(0, 0, 0, 8) };
            Container.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(16) });
            Container.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            Container.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            Dot = new Ellipse { Width = 8, Height = 8, Fill = UiTheme.TextMuted, VerticalAlignment = VerticalAlignment.Center };
            Grid.SetColumn(Dot, 0);
            Container.Children.Add(Dot);

            StackPanel nameStack = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            nameStack.Children.Add(new TextBlock
            {
                Text = label,
                FontSize = 12.5,
                FontWeight = FontWeights.Medium,
                Foreground = UiTheme.TextPrimary,
                FontFamily = new FontFamily("Segoe UI")
            });
            nameStack.Children.Add(new TextBlock
            {
                Text = "  " + portHint,
                FontSize = 11,
                Foreground = UiTheme.TextMuted,
                FontFamily = new FontFamily("Consolas"),
                VerticalAlignment = VerticalAlignment.Center
            });
            Grid.SetColumn(nameStack, 1);
            Container.Children.Add(nameStack);

            StatusText = new TextBlock
            {
                Text = "Stopped",
                FontSize = 11.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextMuted,
                FontFamily = new FontFamily("Segoe UI"),
                VerticalAlignment = VerticalAlignment.Center
            };
            Grid.SetColumn(StatusText, 2);
            Container.Children.Add(StatusText);
        }

        public void SetState(bool running, string runningText, string stoppedText)
        {
            Dot.Fill = running ? UiTheme.PillGreenText : UiTheme.TextMuted;
            StatusText.Text = running ? runningText : stoppedText;
            StatusText.Foreground = running ? UiTheme.PillGreenText : UiTheme.TextMuted;
        }
    }

    public class CreateAdminModal : Window
    {
        public string FullNameValue { get; private set; }
        public string UsernameValue { get; private set; }
        public string EmailValue { get; private set; }
        public string PasswordValue { get; private set; }

        public CreateAdminModal(Window owner)
        {
            Title = "Create Administrator Account";
            Owner = owner;
            WindowStartupLocation = WindowStartupLocation.CenterOwner;
            Width = 440;
            SizeToContent = SizeToContent.Height;
            ResizeMode = ResizeMode.NoResize;
            Background = UiTheme.BgCanvas;
            Foreground = UiTheme.TextPrimary;
            SourceInitialized += delegate { NativeMethods.EnableDarkTitleBar(this); };

            StackPanel root = new StackPanel { Margin = new Thickness(24, 20, 24, 22) };

            root.Children.Add(new TextBlock
            {
                Text = "Create Administrator Account",
                FontSize = 17,
                FontWeight = FontWeights.Bold,
                Foreground = UiTheme.TextPrimary,
                FontFamily = new FontFamily("Segoe UI")
            });
            root.Children.Add(new TextBlock
            {
                Text = "Provision a verified administrator for the Administrator Portal.",
                FontSize = 12,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 4, 0, 16),
                TextWrapping = TextWrapping.Wrap
            });

            TextBox nameBox = AddField(root, "Full Name", "e.g. Dr. Ananya Sen");
            TextBox userBox = AddField(root, "Username (min 3 chars)", "e.g. admin");
            TextBox emailBox = AddField(root, "Email Address", "e.g. admin@quizapp.local");

            root.Children.Add(new TextBlock
            {
                Text = "Password (min 8 chars, upper, lower & number)",
                FontSize = 12,
                FontWeight = FontWeights.Medium,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 0, 0, 5)
            });
            PasswordBox passBox = UiTheme.CreateDarkPasswordInput();
            passBox.Margin = new Thickness(0, 0, 0, 12);
            root.Children.Add(passBox);

            TextBlock errText = new TextBlock
            {
                Text = "",
                FontSize = 11.5,
                Foreground = UiTheme.AccentRedText,
                Margin = new Thickness(0, 0, 0, 12),
                TextWrapping = TextWrapping.Wrap,
                Visibility = Visibility.Collapsed
            };
            root.Children.Add(errText);

            StackPanel btnRow = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right };
            Button cancelBtn = UiTheme.CreateStyledButton("Cancel", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 36, 12.5, FontWeights.Medium);
            cancelBtn.Margin = new Thickness(0, 0, 10, 0);
            cancelBtn.Click += delegate { DialogResult = false; Close(); };

            Button createBtn = UiTheme.CreateStyledButton("Create Administrator", UiTheme.AccentBlue, UiTheme.AccentBlueHover, Brushes.White, null, 36, 12.5, FontWeights.SemiBold);
            createBtn.Click += delegate
            {
                string fn = nameBox.Text.Trim();
                string un = userBox.Text.Trim();
                string em = emailBox.Text.Trim();
                string pw = passBox.Password;

                if (fn.Length < 2) { ShowErr(errText, "Full name must be at least 2 characters."); return; }
                if (un.Length < 3) { ShowErr(errText, "Username must be at least 3 characters."); return; }
                if (!em.Contains("@") || !em.Contains(".")) { ShowErr(errText, "Enter a valid email address."); return; }
                if (pw.Length < 8 || !Regex.IsMatch(pw, "[A-Z]") || !Regex.IsMatch(pw, "[a-z]") || !Regex.IsMatch(pw, "[0-9]"))
                {
                    ShowErr(errText, "Password must be 8+ characters with uppercase, lowercase, and a digit.");
                    return;
                }

                FullNameValue = fn;
                UsernameValue = un;
                EmailValue = em;
                PasswordValue = pw;
                DialogResult = true;
                Close();
            };

            btnRow.Children.Add(cancelBtn);
            btnRow.Children.Add(createBtn);
            root.Children.Add(btnRow);

            Content = root;
        }

        private static void ShowErr(TextBlock tb, string msg)
        {
            tb.Text = msg;
            tb.Visibility = Visibility.Visible;
        }

        private static TextBox AddField(StackPanel parent, string label, string hint)
        {
            parent.Children.Add(new TextBlock
            {
                Text = label,
                FontSize = 12,
                FontWeight = FontWeights.Medium,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 0, 0, 5)
            });
            TextBox tb = UiTheme.CreateDarkInput(hint);
            tb.Margin = new Thickness(0, 0, 0, 12);
            parent.Children.Add(tb);
            return tb;
        }
    }

    public class DemoSeedModal : Window
    {
        public string AdminPasswordValue { get; private set; }
        public string LearnerPasswordValue { get; private set; }

        public DemoSeedModal(Window owner)
        {
            Title = "Seed University Demo Data";
            Owner = owner;
            WindowStartupLocation = WindowStartupLocation.CenterOwner;
            Width = 440;
            SizeToContent = SizeToContent.Height;
            ResizeMode = ResizeMode.NoResize;
            Background = UiTheme.BgCanvas;
            Foreground = UiTheme.TextPrimary;
            SourceInitialized += delegate { NativeMethods.EnableDarkTitleBar(this); };

            StackPanel root = new StackPanel { Margin = new Thickness(24, 20, 24, 22) };
            root.Children.Add(new TextBlock
            {
                Text = "Seed University Demo Data",
                FontSize = 17,
                FontWeight = FontWeights.Bold,
                Foreground = UiTheme.TextPrimary
            });
            root.Children.Add(new TextBlock
            {
                Text = "Creates classroom CS-DEMO-2026, active midterm exam EXAM-CS-MIDTERM, and demo Admin (admin@quizapp.local) & Learner (student@quizapp.local) accounts.",
                FontSize = 12,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 4, 0, 16),
                TextWrapping = TextWrapping.Wrap
            });

            root.Children.Add(new TextBlock { Text = "Demo Admin Password", FontSize = 12, Foreground = UiTheme.TextSecondary, Margin = new Thickness(0, 0, 0, 5) });
            PasswordBox adminPw = UiTheme.CreateDarkPasswordInput();
            adminPw.Margin = new Thickness(0, 0, 0, 12);
            root.Children.Add(adminPw);

            root.Children.Add(new TextBlock { Text = "Demo Learner Password", FontSize = 12, Foreground = UiTheme.TextSecondary, Margin = new Thickness(0, 0, 0, 5) });
            PasswordBox userPw = UiTheme.CreateDarkPasswordInput();
            userPw.Margin = new Thickness(0, 0, 0, 12);
            root.Children.Add(userPw);

            TextBlock errText = new TextBlock
            {
                Text = "",
                FontSize = 11.5,
                Foreground = UiTheme.AccentRedText,
                Margin = new Thickness(0, 0, 0, 12),
                Visibility = Visibility.Collapsed
            };
            root.Children.Add(errText);

            StackPanel btnRow = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right };
            Button cancelBtn = UiTheme.CreateStyledButton("Cancel", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 36, 12.5, FontWeights.Medium);
            cancelBtn.Margin = new Thickness(0, 0, 10, 0);
            cancelBtn.Click += delegate { DialogResult = false; Close(); };

            Button runBtn = UiTheme.CreateStyledButton("Seed Demo Dataset", UiTheme.AccentBlue, UiTheme.AccentBlueHover, Brushes.White, null, 36, 12.5, FontWeights.SemiBold);
            runBtn.Click += delegate
            {
                if (adminPw.Password.Length < 8 || userPw.Password.Length < 8)
                {
                    errText.Text = "Both passwords must be at least 8 characters.";
                    errText.Visibility = Visibility.Visible;
                    return;
                }
                AdminPasswordValue = adminPw.Password;
                LearnerPasswordValue = userPw.Password;
                DialogResult = true;
                Close();
            };

            btnRow.Children.Add(cancelBtn);
            btnRow.Children.Add(runBtn);
            root.Children.Add(btnRow);
            Content = root;
        }
    }

    public enum NoticeTone
    {
        Info,
        Success,
        Warning,
        Error
    }

    public class ThemedNoticeModal : Window
    {
        public bool Confirmed { get; private set; }

        public ThemedNoticeModal(Window owner, string title, string message, NoticeTone tone, string primaryLabel, string secondaryLabel)
        {
            Title = title;
            if (owner != null && owner.IsVisible)
            {
                Owner = owner;
                WindowStartupLocation = WindowStartupLocation.CenterOwner;
            }
            else
            {
                WindowStartupLocation = WindowStartupLocation.CenterScreen;
            }
            Width = 440;
            SizeToContent = SizeToContent.Height;
            ResizeMode = ResizeMode.NoResize;
            Background = UiTheme.BgCanvas;
            Foreground = UiTheme.TextPrimary;
            SourceInitialized += delegate { NativeMethods.EnableDarkTitleBar(this); };

            SolidColorBrush pillBg = UiTheme.PillBlueBg;
            SolidColorBrush pillFg = UiTheme.PillBlueText;
            string toneText = "INFO";
            if (tone == NoticeTone.Success) { pillBg = UiTheme.PillGreenBg; pillFg = UiTheme.PillGreenText; toneText = "SUCCESS"; }
            else if (tone == NoticeTone.Warning) { pillBg = UiTheme.PillAmberBg; pillFg = UiTheme.PillAmberText; toneText = "NOTICE"; }
            else if (tone == NoticeTone.Error) { pillBg = UiTheme.PillRedBg; pillFg = UiTheme.PillRedText; toneText = "ERROR"; }

            StackPanel root = new StackPanel { Margin = new Thickness(24, 20, 24, 20), Background = UiTheme.BgCanvas };

            StackPanel headerRow = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            Border toneBadge = new Border
            {
                CornerRadius = new CornerRadius(6),
                Background = pillBg,
                Padding = new Thickness(8, 2.5, 8, 2.5),
                Margin = new Thickness(0, 0, 10, 0),
                VerticalAlignment = VerticalAlignment.Center
            };
            toneBadge.Child = new TextBlock { Text = toneText, FontSize = 10, FontWeight = FontWeights.Bold, Foreground = pillFg };
            headerRow.Children.Add(toneBadge);
            headerRow.Children.Add(new TextBlock
            {
                Text = title,
                FontSize = 15.5,
                FontWeight = FontWeights.Bold,
                Foreground = UiTheme.TextPrimary,
                VerticalAlignment = VerticalAlignment.Center,
                TextWrapping = TextWrapping.Wrap
            });
            root.Children.Add(headerRow);

            root.Children.Add(new TextBlock
            {
                Text = message,
                FontSize = 12.5,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 12, 0, 18),
                LineHeight = 19,
                TextWrapping = TextWrapping.Wrap
            });

            StackPanel btnRow = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right };
            if (!string.IsNullOrEmpty(secondaryLabel))
            {
                Button secBtn = UiTheme.CreateStyledButton(secondaryLabel, UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 34, 12, FontWeights.Medium);
                secBtn.Margin = new Thickness(0, 0, 10, 0);
                secBtn.Click += delegate { Confirmed = false; DialogResult = false; Close(); };
                btnRow.Children.Add(secBtn);
            }

            SolidColorBrush primBg = tone == NoticeTone.Error ? UiTheme.BrushFrom("#DC2626") : (tone == NoticeTone.Success ? UiTheme.AccentGreen : UiTheme.AccentBlue);
            Button priBtn = UiTheme.CreateStyledButton(primaryLabel ?? "OK", primBg, primBg, Brushes.White, null, 34, 12, FontWeights.SemiBold);
            priBtn.MinWidth = 84;
            priBtn.Click += delegate { Confirmed = true; DialogResult = true; Close(); };
            btnRow.Children.Add(priBtn);

            root.Children.Add(btnRow);
            Content = root;
        }

        public static bool Ask(Window owner, string title, string message, NoticeTone tone, string yesLabel, string noLabel)
        {
            ThemedNoticeModal m = new ThemedNoticeModal(owner, title, message, tone, yesLabel, noLabel);
            m.ShowDialog();
            return m.Confirmed;
        }

        public static void ShowInfo(Window owner, string title, string message, NoticeTone tone)
        {
            ThemedNoticeModal m = new ThemedNoticeModal(owner, title, message, tone, "OK", null);
            m.ShowDialog();
        }
    }

    public class LauncherWindow : Window
    {
        private readonly string _rootDir;
        private readonly string _launcherScript;
        private PrereqSnapshot _lastSnapshot = new PrereqSnapshot();
        private bool _isBusy;
        private readonly DispatcherTimer _pollTimer;

        // Header controls
        private Border _headerStatusPill;
        private Ellipse _headerStatusDot;
        private TextBlock _headerStatusText;
        private Button _updateCheckBtn;
        private Button _refreshBtn;
        private Border _updateBanner;
        private TextBlock _updateBannerText;
        private Button _installUpdateBtn;
        private ReleaseCheckInfo _latestReleaseInfo;

        // Hero action controls
        private TextBlock _heroTitle;
        private TextBlock _heroSubtitle;
        private Button _primaryActionBtn;
        private Button _stopBtn;
        private ProgressBar _progressBar;
        private TextBlock _stepStatusText;

        // Prerequisite rows
        private PrereqRowView _rowNode;
        private PrereqRowView _rowDocker;
        private PrereqRowView _rowPackages;
        private PrereqRowView _rowDatabase;
        private PrereqRowView _rowBuild;
        private Button _prereqInstallBtn;

        // Service indicators & tool buttons
        private ServiceRowView _svcWeb;
        private ServiceRowView _svcRealtime;
        private ServiceRowView _svcDocker;
        private Button _portalUserBtn;
        private Button _portalAdminBtn;
        private Button _portalApiBtn;
        private Button _btnAdmin;
        private Button _btnRebuild;
        private Button _btnBackup;
        private Button _btnDemo;
        private Button _btnHealth;

        // Activity log
        private TextBox _logBox;

        public LauncherWindow(string rootDir)
        {
            _rootDir = rootDir;
            _launcherScript = Path.Combine(rootDir, Path.Combine("scripts", "launcher.mjs"));

            Title = "QuizApp Control Center";
            Width = 890;
            Height = 735;
            MinWidth = 820;
            MinHeight = 705;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            Background = UiTheme.BgCanvas;
            Foreground = UiTheme.TextPrimary;
            FontFamily = new FontFamily("Segoe UI");

            ApplyDarkScrollBarTheme();
            TryLoadWindowIcon();
            SourceInitialized += delegate { NativeMethods.EnableDarkTitleBar(this); };

            BuildLayout();

            _pollTimer = new DispatcherTimer();
            _pollTimer.Interval = TimeSpan.FromSeconds(4);
            _pollTimer.Tick += async delegate
            {
                if (!_isBusy) await RefreshStatusAsync(false);
            };

            Loaded += async delegate
            {
                string ver = EnvironmentHelper.GetLocalVersion(_rootDir);
                AppendLog("QuizApp Control Center v" + ver + " initialized.");
                AppendLog("Scanning system prerequisites and live service health...");
                await RefreshStatusAsync(true);
                _pollTimer.Start();
                await CheckForUpdatesAsync(false);
            };

            Closing += delegate(object sender, System.ComponentModel.CancelEventArgs e)
            {
                if (_isBusy)
                {
                    bool leave = ThemedNoticeModal.Ask(
                        this,
                        "Operation in Progress",
                        "QuizApp Control Center is currently running a setup or maintenance task.\n\nClose the window anyway?",
                        NoticeTone.Warning,
                        "Close Anyway",
                        "Keep Open");
                    if (!leave) e.Cancel = true;
                }
            };

            Closed += delegate
            {
                _pollTimer.Stop();
            };
        }

        private void ApplyDarkScrollBarTheme()
        {
            try
            {
                string xaml =
                    "<Style xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' TargetType='ScrollBar'>" +
                    "  <Setter Property='Width' Value='8'/>" +
                    "  <Setter Property='MinWidth' Value='8'/>" +
                    "  <Setter Property='Background' Value='Transparent'/>" +
                    "  <Setter Property='Template'>" +
                    "    <Setter.Value>" +
                    "      <ControlTemplate TargetType='ScrollBar'>" +
                    "        <Grid Background='Transparent'>" +
                    "          <Track Name='PART_Track' IsDirectionReversed='True'>" +
                    "            <Track.Thumb>" +
                    "              <Thumb>" +
                    "                <Thumb.Template>" +
                    "                  <ControlTemplate TargetType='Thumb'>" +
                    "                    <Border CornerRadius='4' Margin='1,0,1,0' Background='#334155'/>" +
                    "                  </ControlTemplate>" +
                    "                </Thumb.Template>" +
                    "              </Thumb>" +
                    "            </Track.Thumb>" +
                    "          </Track>" +
                    "        </Grid>" +
                    "      </ControlTemplate>" +
                    "    </Setter.Value>" +
                    "  </Setter>" +
                    "</Style>";
                Style sbStyle = (Style)System.Windows.Markup.XamlReader.Parse(xaml);
                Resources.Add(typeof(ScrollBar), sbStyle);
            }
            catch
            {
                // Fallback to default scrollbar
            }
        }

        private void TryLoadWindowIcon()
        {
            try
            {
                string icoPath = Path.Combine(_rootDir, Path.Combine("scripts", "quizapp.ico"));
                if (File.Exists(icoPath))
                {
                    Icon = BitmapFrame.Create(new Uri(icoPath, UriKind.Absolute));
                }
            }
            catch
            {
                // Keep embedded executable icon
            }
        }

        private void BuildLayout()
        {
            Grid rootGrid = new Grid { Background = UiTheme.BgCanvas };
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Header
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Optional Update Banner
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Hero Strip
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // 2-column dashboard (never clips!)
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star), MinHeight = 115 }); // Activity Console flexes
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Footer

            // ================= ROW 0: HEADER =================
            Border header = new Border
            {
                Background = UiTheme.BgHeader,
                BorderBrush = UiTheme.BorderSubtle,
                BorderThickness = new Thickness(0, 0, 0, 1),
                Padding = new Thickness(24, 12, 24, 12)
            };
            Grid headerGrid = new Grid();
            headerGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            headerGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel brandLeft = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };

            Border logoWrap = new Border
            {
                Width = 42,
                Height = 42,
                CornerRadius = new CornerRadius(10),
                Background = UiTheme.AccentBlue,
                Margin = new Thickness(0, 0, 13, 0),
                ClipToBounds = true
            };
            string pngIcon = Path.Combine(_rootDir, Path.Combine("src", Path.Combine("app", "icon.png")));
            if (File.Exists(pngIcon))
            {
                try
                {
                    BitmapImage bmp = new BitmapImage();
                    bmp.BeginInit();
                    bmp.UriSource = new Uri(pngIcon, UriKind.Absolute);
                    bmp.CacheOption = BitmapCacheOption.OnLoad;
                    bmp.EndInit();
                    logoWrap.Background = Brushes.Transparent;
                    logoWrap.Child = new Image { Source = bmp, Stretch = Stretch.UniformToFill };
                }
                catch
                {
                    logoWrap.Child = new TextBlock { Text = "Q", FontSize = 20, FontWeight = FontWeights.Bold, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
                }
            }
            else
            {
                logoWrap.Child = new TextBlock { Text = "Q", FontSize = 20, FontWeight = FontWeights.Bold, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            }
            brandLeft.Children.Add(logoWrap);

            StackPanel titleStack = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            StackPanel titleTopRow = new StackPanel { Orientation = Orientation.Horizontal };
            titleTopRow.Children.Add(new TextBlock
            {
                Text = "QuizApp",
                FontSize = 18,
                FontWeight = FontWeights.Bold,
                Foreground = UiTheme.TextPrimary
            });
            Border verPill = new Border
            {
                CornerRadius = new CornerRadius(8),
                Background = UiTheme.PillBlueBg,
                Padding = new Thickness(7, 2, 7, 2),
                Margin = new Thickness(8, 0, 0, 0),
                VerticalAlignment = VerticalAlignment.Center
            };
            verPill.Child = new TextBlock { Text = "v" + EnvironmentHelper.GetLocalVersion(_rootDir), FontSize = 10.5, FontWeight = FontWeights.SemiBold, Foreground = UiTheme.PillBlueText };
            titleTopRow.Children.Add(verPill);

            titleStack.Children.Add(titleTopRow);
            titleStack.Children.Add(new TextBlock
            {
                Text = "Learn. Challenge. Improve.  ·  Desktop Control Center",
                FontSize = 11.5,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 2, 0, 0)
            });
            brandLeft.Children.Add(titleStack);
            Grid.SetColumn(brandLeft, 0);
            headerGrid.Children.Add(brandLeft);

            StackPanel headerRight = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            _headerStatusPill = new Border
            {
                CornerRadius = new CornerRadius(14),
                Background = UiTheme.PillGrayBg,
                Padding = new Thickness(12, 6, 12, 6),
                Margin = new Thickness(0, 0, 10, 0),
                VerticalAlignment = VerticalAlignment.Center
            };
            StackPanel pillContent = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            _headerStatusDot = new Ellipse { Width = 8, Height = 8, Fill = UiTheme.TextMuted, Margin = new Thickness(0, 0, 7, 0), VerticalAlignment = VerticalAlignment.Center };
            _headerStatusText = new TextBlock { Text = "Checking...", FontSize = 12, FontWeight = FontWeights.SemiBold, Foreground = UiTheme.PillGrayText };
            pillContent.Children.Add(_headerStatusDot);
            pillContent.Children.Add(_headerStatusText);
            _headerStatusPill.Child = pillContent;
            headerRight.Children.Add(_headerStatusPill);

            _updateCheckBtn = UiTheme.CreateStyledButton("Check Updates", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.PillBlueText, UiTheme.BorderSubtle, 32, 11.5, FontWeights.Medium);
            _updateCheckBtn.Margin = new Thickness(0, 0, 8, 0);
            _updateCheckBtn.Click += async delegate { await CheckForUpdatesAsync(true); };
            headerRight.Children.Add(_updateCheckBtn);

            _refreshBtn = UiTheme.CreateStyledButton("Refresh", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 32, 12, FontWeights.Medium);
            _refreshBtn.Click += async delegate { await RefreshStatusAsync(true); };
            headerRight.Children.Add(_refreshBtn);

            Grid.SetColumn(headerRight, 1);
            headerGrid.Children.Add(headerRight);
            header.Child = headerGrid;
            Grid.SetRow(header, 0);
            rootGrid.Children.Add(header);

            // ================= ROW 1: AUTO-UPDATE BANNER (HIDDEN UNTIL NEW RELEASE FOUND) =================
            _updateBanner = new Border
            {
                Background = UiTheme.PillBlueBg,
                BorderBrush = UiTheme.BrushFrom("#1D4ED8"),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Margin = new Thickness(24, 10, 24, 0),
                Padding = new Thickness(14, 9, 14, 9),
                Visibility = Visibility.Collapsed
            };
            Grid updGrid = new Grid();
            updGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            updGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            _updateBannerText = new TextBlock
            {
                Text = "A new QuizApp release is available.",
                FontSize = 12,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.PillBlueText,
                VerticalAlignment = VerticalAlignment.Center,
                TextWrapping = TextWrapping.Wrap
            };
            Grid.SetColumn(_updateBannerText, 0);
            updGrid.Children.Add(_updateBannerText);

            StackPanel updBtns = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            Button relNotesBtn = UiTheme.CreateStyledButton("Release Notes", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 28, 11, FontWeights.Medium);
            relNotesBtn.Margin = new Thickness(10, 0, 8, 0);
            relNotesBtn.Click += delegate
            {
                string target = (_latestReleaseInfo != null && !string.IsNullOrEmpty(_latestReleaseInfo.ReleaseUrl))
                    ? _latestReleaseInfo.ReleaseUrl
                    : "https://github.com/Saubantik/QuizApp/releases";
                OpenUrl(target);
            };
            _installUpdateBtn = UiTheme.CreateStyledButton("Install Update Now", UiTheme.AccentBlue, UiTheme.AccentBlueHover, Brushes.White, null, 28, 11, FontWeights.SemiBold);
            _installUpdateBtn.Click += async delegate { await HandleApplyUpdateAsync(); };
            updBtns.Children.Add(relNotesBtn);
            updBtns.Children.Add(_installUpdateBtn);
            Grid.SetColumn(updBtns, 1);
            updGrid.Children.Add(updBtns);
            _updateBanner.Child = updGrid;
            Grid.SetRow(_updateBanner, 1);
            rootGrid.Children.Add(_updateBanner);

            // ================= ROW 1: HERO ACTION CARD =================
            Border heroCard = new Border
            {
                Background = UiTheme.BgCard,
                BorderBrush = UiTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(12),
                Margin = new Thickness(24, 12, 24, 0),
                Padding = new Thickness(18, 13, 18, 13)
            };
            StackPanel heroStack = new StackPanel();
            Grid heroTop = new Grid();
            heroTop.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            heroTop.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel heroTextCol = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 16, 0) };
            _heroTitle = new TextBlock
            {
                Text = "Checking System Prerequisites...",
                FontSize = 15.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextPrimary
            };
            _heroSubtitle = new TextBlock
            {
                Text = "Verifying Node.js, Docker Desktop, dependencies, database, and build status.",
                FontSize = 12,
                Foreground = UiTheme.TextSecondary,
                Margin = new Thickness(0, 3, 0, 0),
                TextWrapping = TextWrapping.Wrap
            };
            heroTextCol.Children.Add(_heroTitle);
            heroTextCol.Children.Add(_heroSubtitle);
            Grid.SetColumn(heroTextCol, 0);
            heroTop.Children.Add(heroTextCol);

            StackPanel heroBtns = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            _primaryActionBtn = UiTheme.CreateStyledButton("Launch QuizApp", UiTheme.AccentBlue, UiTheme.AccentBlueHover, Brushes.White, null, 40, 13, FontWeights.SemiBold);
            _primaryActionBtn.MinWidth = 175;
            _primaryActionBtn.Click += async delegate { await HandlePrimaryActionAsync(); };
            heroBtns.Children.Add(_primaryActionBtn);

            _stopBtn = UiTheme.CreateStyledButton("Stop QuizApp", UiTheme.AccentRedBg, UiTheme.BrushFrom("#591C27"), UiTheme.AccentRedText, UiTheme.AccentRedBorder, 40, 12.5, FontWeights.SemiBold);
            _stopBtn.Margin = new Thickness(10, 0, 0, 0);
            _stopBtn.IsEnabled = false;
            _stopBtn.Click += async delegate { await HandleStopAsync(); };
            heroBtns.Children.Add(_stopBtn);

            Grid.SetColumn(heroBtns, 1);
            heroTop.Children.Add(heroBtns);
            heroStack.Children.Add(heroTop);

            _progressBar = new ProgressBar
            {
                Height = 5,
                Margin = new Thickness(0, 13, 0, 6),
                Background = UiTheme.BrushFrom("#1E293B"),
                Foreground = UiTheme.AccentBlueHover,
                BorderThickness = new Thickness(0),
                Minimum = 0,
                Maximum = 100,
                Value = 0
            };
            heroStack.Children.Add(_progressBar);

            _stepStatusText = new TextBlock
            {
                Text = "Ready",
                FontSize = 11.5,
                Foreground = UiTheme.TextMuted
            };
            heroStack.Children.Add(_stepStatusText);

            heroCard.Child = heroStack;
            Grid.SetRow(heroCard, 2);
            rootGrid.Children.Add(heroCard);

            // ================= ROW 2: TWO-COLUMN BODY =================
            Grid bodyGrid = new Grid { Margin = new Thickness(24, 12, 24, 0) };
            bodyGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.22, GridUnitType.Star) });
            bodyGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(14) });
            bodyGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.0, GridUnitType.Star) });

            // Left Card: Prerequisites
            Border prereqCard = new Border
            {
                Background = UiTheme.BgCard,
                BorderBrush = UiTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(12),
                Padding = new Thickness(16, 13, 16, 9)
            };
            DockPanel prereqDock = new DockPanel();

            Grid prereqHeader = new Grid { Margin = new Thickness(0, 0, 0, 10) };
            prereqHeader.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            prereqHeader.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            prereqHeader.Children.Add(new TextBlock
            {
                Text = "System Prerequisites",
                FontSize = 13.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextPrimary,
                VerticalAlignment = VerticalAlignment.Center
            });
            _prereqInstallBtn = UiTheme.CreateStyledButton("Auto-Install Missing", UiTheme.PillBlueBg, UiTheme.AccentBlue, UiTheme.PillBlueText, UiTheme.BrushFrom("#1E40AF"), 28, 11.5, FontWeights.SemiBold);
            _prereqInstallBtn.Click += async delegate { await HandleInstallPrerequisitesOnlyAsync(); };
            Grid.SetColumn(_prereqInstallBtn, 1);
            prereqHeader.Children.Add(_prereqInstallBtn);
            DockPanel.SetDock(prereqHeader, Dock.Top);
            prereqDock.Children.Add(prereqHeader);

            StackPanel prereqList = new StackPanel();
            _rowNode = new PrereqRowView("Node.js Runtime (v20+)", "Checking installation...");
            _rowDocker = new PrereqRowView("Docker Desktop", "Checking container engine...");
            _rowPackages = new PrereqRowView("Dependencies & Prisma ORM", "Checking node_modules & client...");
            _rowDatabase = new PrereqRowView("Environment & Question Bank", "Checking .env & seeded database...");
            _rowBuild = new PrereqRowView("Production Web Bundle", "Checking compiled Next.js build...");

            prereqList.Children.Add(_rowNode.Container);
            prereqList.Children.Add(_rowDocker.Container);
            prereqList.Children.Add(_rowPackages.Container);
            prereqList.Children.Add(_rowDatabase.Container);
            prereqList.Children.Add(_rowBuild.Container);
            prereqDock.Children.Add(prereqList);

            prereqCard.Child = prereqDock;
            Grid.SetColumn(prereqCard, 0);
            bodyGrid.Children.Add(prereqCard);

            // Right Card: Live Services & Management Tools
            Border rightCard = new Border
            {
                Background = UiTheme.BgCard,
                BorderBrush = UiTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(12),
                Padding = new Thickness(16, 13, 16, 13)
            };
            StackPanel rightStack = new StackPanel();
            rightStack.Children.Add(new TextBlock
            {
                Text = "Live Services",
                FontSize = 13.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextPrimary,
                Margin = new Thickness(0, 0, 0, 10)
            });

            _svcWeb = new ServiceRowView("Web App", ":3000");
            _svcRealtime = new ServiceRowView("Multiplayer Server", ":4001");
            _svcDocker = new ServiceRowView("PostgreSQL & Redis", "Docker");
            rightStack.Children.Add(_svcWeb.Container);
            rightStack.Children.Add(_svcRealtime.Container);
            rightStack.Children.Add(_svcDocker.Container);

            // Quick Portal Jump Strip (enabled when Web App is live)
            Grid portalStrip = new Grid { Margin = new Thickness(0, 2, 0, 6) };
            portalStrip.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            portalStrip.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(6) });
            portalStrip.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            portalStrip.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(6) });
            portalStrip.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(0.85, GridUnitType.Star) });

            _portalUserBtn = UiTheme.CreateStyledButton("Learner Portal", UiTheme.PillBlueBg, UiTheme.AccentBlue, UiTheme.PillBlueText, UiTheme.BrushFrom("#1E3A8A"), 26, 11, FontWeights.SemiBold);
            _portalUserBtn.Padding = new Thickness(6, 0, 6, 0);
            _portalUserBtn.IsEnabled = false;
            _portalUserBtn.Click += delegate { OpenUrl("http://localhost:3000/login/user"); };
            Grid.SetColumn(_portalUserBtn, 0);
            portalStrip.Children.Add(_portalUserBtn);

            _portalAdminBtn = UiTheme.CreateStyledButton("Admin Portal", UiTheme.PillBlueBg, UiTheme.AccentBlue, UiTheme.PillBlueText, UiTheme.BrushFrom("#1E3A8A"), 26, 11, FontWeights.SemiBold);
            _portalAdminBtn.Padding = new Thickness(6, 0, 6, 0);
            _portalAdminBtn.IsEnabled = false;
            _portalAdminBtn.Click += delegate { OpenUrl("http://localhost:3000/login/admin"); };
            Grid.SetColumn(_portalAdminBtn, 2);
            portalStrip.Children.Add(_portalAdminBtn);

            _portalApiBtn = UiTheme.CreateStyledButton("API Spec", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextSecondary, UiTheme.BorderSubtle, 26, 11, FontWeights.Medium);
            _portalApiBtn.Padding = new Thickness(6, 0, 6, 0);
            _portalApiBtn.IsEnabled = false;
            _portalApiBtn.Click += delegate { OpenUrl("http://localhost:3000/api/openapi"); };
            Grid.SetColumn(_portalApiBtn, 4);
            portalStrip.Children.Add(_portalApiBtn);

            rightStack.Children.Add(portalStrip);

            rightStack.Children.Add(new Border
            {
                Height = 1,
                Background = UiTheme.BorderSubtle,
                Margin = new Thickness(0, 4, 0, 10)
            });

            rightStack.Children.Add(new TextBlock
            {
                Text = "Quick Management",
                FontSize = 13.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextPrimary,
                Margin = new Thickness(0, 0, 0, 8)
            });

            Grid toolsGrid = new Grid();
            toolsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            toolsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(8) });
            toolsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            toolsGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            toolsGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(7) });
            toolsGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

            _btnAdmin = UiTheme.CreateStyledButton("Create Admin", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 33, 12, FontWeights.Medium);
            _btnAdmin.Click += async delegate { await HandleCreateAdminAsync(); };
            Grid.SetRow(_btnAdmin, 0); Grid.SetColumn(_btnAdmin, 0);
            toolsGrid.Children.Add(_btnAdmin);

            _btnRebuild = UiTheme.CreateStyledButton("Rebuild App", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 33, 12, FontWeights.Medium);
            _btnRebuild.Click += async delegate { await HandleRebuildAsync(); };
            Grid.SetRow(_btnRebuild, 0); Grid.SetColumn(_btnRebuild, 2);
            toolsGrid.Children.Add(_btnRebuild);

            _btnBackup = UiTheme.CreateStyledButton("Backup DB", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 33, 12, FontWeights.Medium);
            _btnBackup.Click += async delegate { await HandleBackupAsync(); };
            Grid.SetRow(_btnBackup, 2); Grid.SetColumn(_btnBackup, 0);
            toolsGrid.Children.Add(_btnBackup);

            _btnDemo = UiTheme.CreateStyledButton("Seed Demo Data", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextPrimary, UiTheme.BorderSubtle, 33, 12, FontWeights.Medium);
            _btnDemo.Click += async delegate { await HandleDemoSeedAsync(); };
            Grid.SetRow(_btnDemo, 2); Grid.SetColumn(_btnDemo, 2);
            toolsGrid.Children.Add(_btnDemo);

            rightStack.Children.Add(toolsGrid);

            _btnHealth = UiTheme.CreateStyledButton("Run System Health Diagnostics", UiTheme.BrushFrom("#0E1627"), UiTheme.BorderSubtle, UiTheme.TextSecondary, UiTheme.BorderSubtle, 32, 11.5, FontWeights.Medium);
            _btnHealth.Margin = new Thickness(0, 7, 0, 0);
            _btnHealth.Click += async delegate { await HandleHealthCheckAsync(); };
            rightStack.Children.Add(_btnHealth);

            rightCard.Child = rightStack;
            Grid.SetColumn(rightCard, 2);
            bodyGrid.Children.Add(rightCard);

            Grid.SetRow(bodyGrid, 3);
            rootGrid.Children.Add(bodyGrid);

            // ================= ROW 3: ACTIVITY CONSOLE =================
            Border logCard = new Border
            {
                Background = UiTheme.BgTerminal,
                BorderBrush = UiTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Margin = new Thickness(24, 14, 24, 10),
                Padding = new Thickness(12, 8, 12, 8)
            };
            DockPanel logDock = new DockPanel();

            Grid logBar = new Grid { Margin = new Thickness(0, 0, 0, 5) };
            logBar.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            logBar.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            logBar.Children.Add(new TextBlock
            {
                Text = "ACTIVITY LOG",
                FontSize = 10.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = UiTheme.TextMuted,
                VerticalAlignment = VerticalAlignment.Center
            });

            StackPanel logActions = new StackPanel { Orientation = Orientation.Horizontal };
            Button saveLogBtn = UiTheme.CreateStyledButton("Save", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextSecondary, UiTheme.BorderSubtle, 22, 10.5, FontWeights.Medium);
            saveLogBtn.Padding = new Thickness(9, 0, 9, 0);
            saveLogBtn.Margin = new Thickness(0, 0, 6, 0);
            saveLogBtn.Click += delegate
            {
                try
                {
                    string logDir = Path.Combine(_rootDir, "logs");
                    Directory.CreateDirectory(logDir);
                    string file = Path.Combine(logDir, "control-center-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".log");
                    File.WriteAllText(file, _logBox.Text, Encoding.UTF8);
                    SetStepText("Log saved to logs\\" + Path.GetFileName(file));
                }
                catch { }
            };
            Button copyLogBtn = UiTheme.CreateStyledButton("Copy", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextSecondary, UiTheme.BorderSubtle, 22, 10.5, FontWeights.Medium);
            copyLogBtn.Padding = new Thickness(9, 0, 9, 0);
            copyLogBtn.Margin = new Thickness(0, 0, 6, 0);
            copyLogBtn.Click += delegate
            {
                try { Clipboard.SetText(_logBox.Text); SetStepText("Activity log copied to clipboard."); } catch { }
            };
            Button clearLogBtn = UiTheme.CreateStyledButton("Clear", UiTheme.BgCard, UiTheme.BorderSubtle, UiTheme.TextSecondary, UiTheme.BorderSubtle, 22, 10.5, FontWeights.Medium);
            clearLogBtn.Padding = new Thickness(9, 0, 9, 0);
            clearLogBtn.Click += delegate { _logBox.Clear(); };
            logActions.Children.Add(saveLogBtn);
            logActions.Children.Add(copyLogBtn);
            logActions.Children.Add(clearLogBtn);
            Grid.SetColumn(logActions, 1);
            logBar.Children.Add(logActions);
            DockPanel.SetDock(logBar, Dock.Top);
            logDock.Children.Add(logBar);

            _logBox = new TextBox
            {
                IsReadOnly = true,
                Background = Brushes.Transparent,
                BorderThickness = new Thickness(0),
                Foreground = UiTheme.BrushFrom("#CBD5E1"),
                FontFamily = new FontFamily("Cascadia Mono, Consolas, Courier New"),
                FontSize = 11.2,
                TextWrapping = TextWrapping.Wrap,
                VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
                AcceptsReturn = true
            };
            logDock.Children.Add(_logBox);
            logCard.Child = logDock;
            Grid.SetRow(logCard, 4);
            rootGrid.Children.Add(logCard);

            // ================= ROW 4: FOOTER =================
            Grid footer = new Grid { Margin = new Thickness(24, 0, 24, 14) };
            footer.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            footer.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel linksLeft = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            linksLeft.Children.Add(CreateFooterLink("http://localhost:3000", delegate { OpenUrl("http://localhost:3000"); }));
            linksLeft.Children.Add(new TextBlock { Text = "  ·  ", FontSize = 11, Foreground = UiTheme.TextMuted });
            linksLeft.Children.Add(CreateFooterLink("Open Project Folder", delegate { OpenUrl(_rootDir); }));
            linksLeft.Children.Add(new TextBlock { Text = "  ·  ", FontSize = 11, Foreground = UiTheme.TextMuted });
            linksLeft.Children.Add(CreateFooterLink("GitHub Repo", delegate { OpenUrl("https://github.com/Saubantik/QuizApp"); }));
            Grid.SetColumn(linksLeft, 0);
            footer.Children.Add(linksLeft);

            TextBlock teamCredit = new TextBlock
            {
                Text = "Saubantik Das · Avidan Gilbert · Ayush Passi · Pallab Sarkar",
                FontSize = 11,
                Foreground = UiTheme.TextMuted,
                VerticalAlignment = VerticalAlignment.Center
            };
            Grid.SetColumn(teamCredit, 1);
            footer.Children.Add(teamCredit);

            Grid.SetRow(footer, 5);
            rootGrid.Children.Add(footer);

            Content = rootGrid;
        }

        private static TextBlock CreateFooterLink(string text, Action onClick)
        {
            TextBlock tb = new TextBlock
            {
                Text = text,
                FontSize = 11,
                Foreground = UiTheme.PillBlueText,
                Cursor = Cursors.Hand
            };
            tb.MouseLeftButtonUp += delegate { onClick(); };
            tb.MouseEnter += delegate { tb.TextDecorations = TextDecorations.Underline; };
            tb.MouseLeave += delegate { tb.TextDecorations = null; };
            return tb;
        }

        private void AppendLog(string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;
            string cleaned = Regex.Replace(message, @"\x1B\[[0-9;?]*[A-Za-z]", "").Trim();
            if (cleaned.Length == 0) return;
            if (cleaned.Length <= 2 && (cleaned == "-" || cleaned == "\\" || cleaned == "|" || cleaned == "/")) return;
            if (cleaned.IndexOf('\u2588') >= 0 || cleaned.IndexOf('\u2592') >= 0 || cleaned.IndexOf('\u2591') >= 0 || cleaned.IndexOf('\u2593') >= 0)
            {
                Match pm = Regex.Match(cleaned, @"(\d{1,3})\s*%");
                if (pm.Success) SetStepText("Downloading package... " + pm.Groups[1].Value + "%");
                return;
            }
            string line = string.Format("[{0}] {1}", DateTime.Now.ToString("HH:mm:ss"), cleaned);
            Dispatcher.BeginInvoke(new Action(delegate()
            {
                if (_logBox.Text.Length > 28000)
                {
                    _logBox.Text = _logBox.Text.Substring(_logBox.Text.Length - 18000);
                }
                _logBox.AppendText(line + Environment.NewLine);
                _logBox.ScrollToEnd();
            }));
        }

        private void SetStepText(string text)
        {
            Dispatcher.BeginInvoke(new Action(delegate() { _stepStatusText.Text = text; }));
        }

        private void SetBusy(bool busy, string stepLabel, bool indeterminate)
        {
            _isBusy = busy;
            Dispatcher.BeginInvoke(new Action(delegate()
            {
                _primaryActionBtn.IsEnabled = !busy;
                _stopBtn.IsEnabled = !busy && (_lastSnapshot.WebRunning || _lastSnapshot.RealtimeRunning);
                _updateCheckBtn.IsEnabled = !busy;
                _installUpdateBtn.IsEnabled = !busy;
                _refreshBtn.IsEnabled = !busy;
                _prereqInstallBtn.IsEnabled = !busy;
                _btnAdmin.IsEnabled = !busy;
                _btnRebuild.IsEnabled = !busy;
                _btnBackup.IsEnabled = !busy;
                _btnDemo.IsEnabled = !busy;
                _btnHealth.IsEnabled = !busy;

                _progressBar.IsIndeterminate = busy && indeterminate;
                if (!busy)
                {
                    _progressBar.IsIndeterminate = false;
                    _progressBar.Value = _lastSnapshot.WebRunning ? 100 : 0;
                }
                if (stepLabel != null) _stepStatusText.Text = stepLabel;
            }));
        }

        private async Task RefreshStatusAsync(bool logSummary)
        {
            PrereqSnapshot snap = await EnvironmentHelper.InspectEnvironmentAsync(_rootDir);
            _lastSnapshot = snap;

            Dispatcher.Invoke(new Action(delegate()
            {
                // Update Prerequisite rows
                if (snap.NodeReady)
                    _rowNode.Update(PrereqState.Ready, "Installed", string.Format("Node.js {0} detected", snap.NodeVersion));
                else if (!string.IsNullOrEmpty(snap.NodeVersion))
                    _rowNode.Update(PrereqState.Missing, "Outdated", string.Format("Found {0} — v20+ required (auto-installs via winget)", snap.NodeVersion));
                else
                    _rowNode.Update(PrereqState.Missing, "Missing", snap.WingetAvailable ? "Will auto-install Node.js LTS via winget" : "Install Node.js v20+ from nodejs.org");

                if (snap.DockerRunning)
                    _rowDocker.Update(PrereqState.Ready, "Running", string.Format("Docker Engine v{0} active", snap.DockerVersion));
                else if (snap.DockerInstalled)
                    _rowDocker.Update(PrereqState.Standby, "Standby", "Installed — starts automatically when launching");
                else
                    _rowDocker.Update(PrereqState.Missing, "Missing", snap.WingetAvailable ? "Will auto-install Docker Desktop via winget" : "Install Docker Desktop or set DATABASE_URL");

                if (snap.PackagesReady && snap.PrismaReady)
                    _rowPackages.Update(PrereqState.Ready, "Ready", "node_modules & Prisma client verified");
                else if (snap.PackagesReady)
                    _rowPackages.Update(PrereqState.Missing, "Generate", "Prisma client will be generated automatically");
                else
                    _rowPackages.Update(PrereqState.Missing, "Missing", "Will run npm install automatically");

                if (snap.EnvReady && snap.DbSeeded)
                    _rowDatabase.Update(PrereqState.Ready, "Seeded", ".env active · 1,023 verified questions ready");
                else if (snap.EnvReady)
                    _rowDatabase.Update(PrereqState.Standby, "Pending", ".env ready — will push schema & seed on launch");
                else
                    _rowDatabase.Update(PrereqState.Missing, "Pending", "Will create .env & seed 1,023 questions automatically");

                if (snap.BuildReady)
                    _rowBuild.Update(PrereqState.Ready, "Built", "Optimized production Next.js bundle ready");
                else
                    _rowBuild.Update(PrereqState.Standby, "Unbuilt", "Will compile production build automatically");

                // Update Live Service Indicators
                string webRunText = snap.DbLatencyMs >= 0 ? string.Format("Running ({0} ms)", snap.DbLatencyMs) : "Running";
                _svcWeb.SetState(snap.WebRunning, webRunText, "Stopped");
                _svcRealtime.SetState(snap.RealtimeRunning, "Running", "Stopped");
                _svcDocker.SetState(snap.DockerRunning, "Engine Active", snap.DockerInstalled ? "Standby" : "Not Installed");
                _portalUserBtn.IsEnabled = snap.WebRunning;
                _portalAdminBtn.IsEnabled = snap.WebRunning;
                _portalApiBtn.IsEnabled = snap.WebRunning;

                // Update Header Pill & Hero CTA
                if (snap.WebRunning)
                {
                    _headerStatusPill.Background = UiTheme.PillGreenBg;
                    _headerStatusDot.Fill = UiTheme.PillGreenText;
                    _headerStatusText.Text = "Running · :3000";
                    _headerStatusText.Foreground = UiTheme.PillGreenText;

                    _heroTitle.Text = "QuizApp is Live and Ready";
                    _heroSubtitle.Text = "Web application is serving at http://localhost:3000" + (snap.RealtimeRunning ? " with live multiplayer active on :4001." : ".");
                    _primaryActionBtn.Content = "Open in Browser";
                    _primaryActionBtn.Background = UiTheme.AccentGreen;
                    _progressBar.Value = 100;
                    if (!_isBusy) _stepStatusText.Text = "All systems operational.";
                }
                else if (snap.HasMissingCore || snap.NeedsProjectSetup)
                {
                    _headerStatusPill.Background = UiTheme.PillAmberBg;
                    _headerStatusDot.Fill = UiTheme.PillAmberText;
                    _headerStatusText.Text = "Setup Required";
                    _headerStatusText.Foreground = UiTheme.PillAmberText;

                    _heroTitle.Text = "One-Click Setup & Launch";
                    _heroSubtitle.Text = "Missing prerequisites will be installed and configured automatically before starting QuizApp.";
                    _primaryActionBtn.Content = "Install & Launch QuizApp";
                    _primaryActionBtn.Background = UiTheme.AccentBlue;
                    _progressBar.Value = 0;
                    if (!_isBusy) _stepStatusText.Text = "Click 'Install & Launch QuizApp' to complete automatic setup.";
                }
                else
                {
                    _headerStatusPill.Background = UiTheme.PillGrayBg;
                    _headerStatusDot.Fill = UiTheme.TextMuted;
                    _headerStatusText.Text = "Stopped";
                    _headerStatusText.Foreground = UiTheme.PillGrayText;

                    _heroTitle.Text = "All Prerequisites Verified";
                    _heroSubtitle.Text = "Node.js, Docker, packages, question bank, and production build are ready.";
                    _primaryActionBtn.Content = "Launch QuizApp";
                    _primaryActionBtn.Background = UiTheme.AccentBlue;
                    _progressBar.Value = 0;
                    if (!_isBusy) _stepStatusText.Text = "Ready to start QuizApp.";
                }

                _prereqInstallBtn.Content = (snap.HasMissingCore || snap.NeedsProjectSetup) ? "Install Missing" : "Re-Verify All";
                if (!_isBusy)
                {
                    _stopBtn.IsEnabled = snap.WebRunning || snap.RealtimeRunning;
                }
            }));

            if (logSummary)
            {
                AppendLog(string.Format(
                    "Status checked — Node: {0}, Docker: {1}, Web: {2}, Realtime: {3}",
                    snap.NodeReady ? snap.NodeVersion : "MISSING",
                    snap.DockerRunning ? "Running" : (snap.DockerInstalled ? "Installed (Standby)" : "MISSING"),
                    snap.WebRunning ? "Running" : "Stopped",
                    snap.RealtimeRunning ? "Running" : "Stopped"
                ));
            }
        }

        private async Task<bool> EnsureAllPrerequisitesAsync(bool buildIfMissing)
        {
            PrereqSnapshot snap = await EnvironmentHelper.InspectEnvironmentAsync(_rootDir);

            // Step 1: Node.js v20+
            if (!snap.NodeReady)
            {
                Dispatcher.Invoke(delegate { _rowNode.Update(PrereqState.Installing, "Installing", "Installing Node.js LTS automatically..."); });
                SetStepText("Installing Node.js LTS (v20+) via Windows Package Manager...");
                AppendLog("Node.js v20+ not found. Attempting automatic installation via winget...");

                string winget = EnvironmentHelper.FindWingetExe();
                if (winget == null)
                {
                    AppendLog("[ERROR] Windows Package Manager (winget) is not available on this system.");
                    bool openNode = ThemedNoticeModal.Ask(
                        this,
                        "Node.js v20+ Required",
                        "Node.js v20+ is required, and Windows Package Manager (winget) was not found on this PC.\n\nOpen the official Node.js download page now?",
                        NoticeTone.Warning,
                        "Open nodejs.org",
                        "Cancel");
                    if (openNode) OpenUrl("https://nodejs.org/");
                    return false;
                }

                int code = await EnvironmentHelper.RunStreamingAsync(
                    winget,
                    "install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements --silent",
                    _rootDir,
                    AppendLog,
                    null);

                EnvironmentHelper.RefreshProcessPath();
                snap = await EnvironmentHelper.InspectEnvironmentAsync(_rootDir);

                if (code != 0 || !snap.NodeReady)
                {
                    Dispatcher.Invoke(delegate { _rowNode.Update(PrereqState.Error, "Failed", "Automatic install failed — install from nodejs.org"); });
                    AppendLog("[ERROR] Node.js automatic installation did not complete (exit code " + code + ").");
                    bool openNodeManual = ThemedNoticeModal.Ask(
                        this,
                        "Node.js Setup",
                        "Automatic Node.js installation did not complete (you may need to approve the Windows installer prompt).\n\nOpen nodejs.org to install Node.js LTS manually?",
                        NoticeTone.Warning,
                        "Open nodejs.org",
                        "Cancel");
                    if (openNodeManual) OpenUrl("https://nodejs.org/");
                    return false;
                }
                AppendLog("Node.js " + snap.NodeVersion + " installed and detected in PATH!");
            }

            // Step 2: Docker Desktop (official elevated installer so HKLM registry keys & WSL2 register cleanly)
            if (!snap.DockerInstalled)
            {
                Dispatcher.Invoke(delegate { _rowDocker.Update(PrereqState.Installing, "Installing", "Downloading official Docker Desktop installer..."); });
                SetStepText("Downloading official Docker Desktop installer...");
                AppendLog("Docker Desktop is missing or incomplete. Launching official elevated installer...");

                int dCode = await EnvironmentHelper.InstallDockerDesktopElevatedAsync(
                    delegate(double pct, string msg)
                    {
                        Dispatcher.BeginInvoke(new Action(delegate()
                        {
                            _progressBar.IsIndeterminate = false;
                            _progressBar.Value = pct;
                            _stepStatusText.Text = msg;
                        }));
                    },
                    AppendLog);

                EnvironmentHelper.RefreshProcessPath();
                snap = await EnvironmentHelper.InspectEnvironmentAsync(_rootDir);

                if (dCode == 3010)
                {
                    Dispatcher.Invoke(delegate { _rowDocker.Update(PrereqState.Standby, "Restart PC", "Reboot Windows to finish Docker Desktop setup"); });
                    AppendLog("[NOTICE] Docker Desktop installed and requires a Windows restart (exit code 3010) before starting.");
                    ThemedNoticeModal.ShowInfo(
                        this,
                        "Restart Required for Docker Desktop",
                        "Docker Desktop installed successfully, but Windows needs a restart to finish initializing WSL2 / Docker services.\n\nPlease restart Windows and re-open QuizApp.exe.",
                        NoticeTone.Info);
                    return false;
                }
                else if (dCode != 0 || !snap.DockerInstalled)
                {
                    Dispatcher.Invoke(delegate { _rowDocker.Update(PrereqState.Error, "Incomplete", "Requires Administrator install from docker.com"); });
                    AppendLog("[WARN] Docker Desktop installation did not finish cleanly (exit code " + dCode + ").");
                    bool openDocker = ThemedNoticeModal.Ask(
                        this,
                        "Docker Desktop Setup Required",
                        dCode == -1223
                            ? "Administrator approval (UAC) is required to install Docker Desktop cleanly.\n\nClick 'Retry' or download Docker Desktop manually from docker.com."
                            : "Docker Desktop could not finish registering automatically (exit code " + dCode + ").\n\nOpen the official Docker Desktop download page to install it manually?",
                        NoticeTone.Warning,
                        "Open docker.com",
                        "Cancel");
                    if (openDocker) OpenUrl("https://www.docker.com/products/docker-desktop/");
                    return false;
                }
                else
                {
                    AppendLog("Docker Desktop installed and registered! Starting Docker Engine...");
                }
            }

            // Step 3: Start Docker Desktop ONLY when properly registered and stopped
            if (snap.DockerInstalled && !snap.DockerRunning && !string.IsNullOrEmpty(snap.DockerDesktopExe) && EnvironmentHelper.IsDockerDesktopRegistered())
            {
                Dispatcher.Invoke(delegate { _rowDocker.Update(PrereqState.Installing, "Starting", "Launching Docker Desktop engine..."); });
                SetStepText("Starting Docker Desktop and waiting for container engine...");
                AppendLog("Launching Docker Desktop (" + snap.DockerDesktopExe + ")...");
                try
                {
                    Process.Start(new ProcessStartInfo { FileName = snap.DockerDesktopExe, UseShellExecute = true });
                }
                catch (Exception ex)
                {
                    AppendLog("[WARN] Unable to launch Docker Desktop: " + ex.Message);
                }

                for (int i = 0; i < 45; i++)
                {
                    await Task.Delay(2000);
                    string dockerExe = EnvironmentHelper.FindDockerExe();
                    if (dockerExe != null)
                    {
                        int c;
                        string outVer = EnvironmentHelper.RunQuickCapture(dockerExe, "info --format \"{{.ServerVersion}}\"", _rootDir, 2500, out c);
                        if (c == 0 && !string.IsNullOrWhiteSpace(outVer))
                        {
                            AppendLog("Docker Engine v" + outVer.Split('\n')[0].Trim() + " is ready!");
                            break;
                        }
                    }
                }
            }

            // Step 4: Project dependencies, Prisma, .env, DB schema/seed, and optional production build
            snap = await EnvironmentHelper.InspectEnvironmentAsync(_rootDir);
            string nodePath = snap.NodeExePath ?? EnvironmentHelper.FindNodeExe();
            if (string.IsNullOrEmpty(nodePath))
            {
                AppendLog("[ERROR] Node.js executable still not located.");
                return false;
            }

            if (!snap.PackagesReady || !snap.PrismaReady || !snap.EnvReady || !snap.DbSeeded || (buildIfMissing && !snap.BuildReady))
            {
                SetStepText("Configuring packages, database schema, question bank, and app bundle...");
                AppendLog("Running project prerequisite setup via scripts\\launcher.mjs --ensure-setup...");
                int setupCode = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --ensure-setup",
                    _rootDir,
                    AppendLog,
                    null);

                if (setupCode != 0)
                {
                    AppendLog("[ERROR] Project setup exited with code " + setupCode + ".");
                    return false;
                }
            }

            await RefreshStatusAsync(false);
            return true;
        }

        private async Task HandleInstallPrerequisitesOnlyAsync()
        {
            SetBusy(true, "Checking and installing any missing prerequisites...", true);
            try
            {
                bool ok = await EnsureAllPrerequisitesAsync(true);
                await RefreshStatusAsync(true);
                SetStepText(ok ? "All prerequisites are installed and verified!" : "Prerequisite check finished with warnings — see Activity Log.");
            }
            catch (Exception ex)
            {
                AppendLog("[ERROR] Prerequisite check failed: " + ex.Message);
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandlePrimaryActionAsync()
        {
            if (_lastSnapshot.WebRunning)
            {
                OpenUrl("http://localhost:3000");
                AppendLog("Opened QuizApp in your default web browser (http://localhost:3000).");
                return;
            }

            SetBusy(true, "Preparing QuizApp environment...", true);
            try
            {
                bool prereqsOk = await EnsureAllPrerequisitesAsync(true);
                if (!prereqsOk)
                {
                    SetStepText("Setup paused — resolve the prerequisite warning above and try again.");
                    return;
                }

                string nodePath = EnvironmentHelper.FindNodeExe();
                if (string.IsNullOrEmpty(nodePath))
                {
                    AppendLog("[ERROR] Node.js not found after prerequisite setup.");
                    return;
                }

                SetStepText("Starting QuizApp Web Server (:3000) and Multiplayer Server (:4001)...");
                AppendLog("Launching QuizApp full stack...");

                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --start",
                    _rootDir,
                    AppendLog,
                    null);

                await RefreshStatusAsync(true);
                if (code == 0 && _lastSnapshot.WebRunning)
                {
                    SetStepText("QuizApp is running at http://localhost:3000!");
                }
                else
                {
                    SetStepText("Startup finished with warnings — inspect Activity Log.");
                }
            }
            catch (Exception ex)
            {
                AppendLog("[ERROR] Failed to launch QuizApp: " + ex.Message);
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleStopAsync()
        {
            string nodePath = EnvironmentHelper.FindNodeExe();
            if (string.IsNullOrEmpty(nodePath)) return;

            SetBusy(true, "Stopping QuizApp servers & Docker containers (preserving database)...", true);
            try
            {
                AppendLog("Stopping QuizApp cleanly...");
                await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --stop",
                    _rootDir,
                    AppendLog,
                    null);
                await RefreshStatusAsync(true);
                SetStepText("QuizApp stopped cleanly. All database data is preserved.");
            }
            catch (Exception ex)
            {
                AppendLog("[ERROR] Stop failed: " + ex.Message);
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleCreateAdminAsync()
        {
            CreateAdminModal modal = new CreateAdminModal(this);
            if (modal.ShowDialog() != true) return;

            SetBusy(true, "Creating Administrator account securely...", true);
            try
            {
                if (!await EnsureAllPrerequisitesAsync(false)) return;
                string nodePath = EnvironmentHelper.FindNodeExe();
                Dictionary<string, string> env = new Dictionary<string, string>();
                env["ADMIN_FULL_NAME"] = modal.FullNameValue;
                env["ADMIN_USERNAME"] = modal.UsernameValue;
                env["ADMIN_EMAIL"] = modal.EmailValue;
                env["ADMIN_PASSWORD"] = modal.PasswordValue;

                AppendLog("Provisioning administrator account (" + modal.EmailValue + ")...");
                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --admin",
                    _rootDir,
                    AppendLog,
                    env);

                if (code == 0)
                {
                    SetStepText("Administrator account created successfully!");
                    ThemedNoticeModal.ShowInfo(
                        this,
                        "Administrator Created",
                        "Administrator account created successfully!\n\nEmail: " + modal.EmailValue + "\nSign in at: http://localhost:3000/login/admin",
                        NoticeTone.Success);
                }
                else
                {
                    SetStepText("Administrator creation failed — check Activity Log.");
                }
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleRebuildAsync()
        {
            SetBusy(true, "Stopping live servers and rebuilding optimized production app...", true);
            try
            {
                if (!await EnsureAllPrerequisitesAsync(false)) return;
                string nodePath = EnvironmentHelper.FindNodeExe();
                AppendLog("Starting clean production build (npm run build)...");
                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --rebuild",
                    _rootDir,
                    AppendLog,
                    null);
                await RefreshStatusAsync(true);
                SetStepText(code == 0 ? "Production build completed! Click 'Launch QuizApp' to run it." : "Production build failed — inspect Activity Log.");
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleBackupAsync()
        {
            SetBusy(true, "Creating PostgreSQL SQL database backup...", true);
            try
            {
                if (!await EnsureAllPrerequisitesAsync(false)) return;
                string nodePath = EnvironmentHelper.FindNodeExe();
                AppendLog("Creating PostgreSQL backup in backups\\...");
                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --backup",
                    _rootDir,
                    AppendLog,
                    null);

                if (code == 0)
                {
                    SetStepText("Database backup saved to backups\\ folder.");
                    string backupsDir = Path.Combine(_rootDir, "backups");
                    if (Directory.Exists(backupsDir))
                    {
                        bool openFolder = ThemedNoticeModal.Ask(
                            this,
                            "Database Backup Complete",
                            "PostgreSQL SQL backup completed and saved inside the backups\\ folder.\n\nWould you like to open the backups folder now?",
                            NoticeTone.Success,
                            "Open Folder",
                            "Close");
                        if (openFolder) OpenUrl(backupsDir);
                    }
                }
                else
                {
                    SetStepText("Database backup failed — inspect Activity Log.");
                }
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleDemoSeedAsync()
        {
            DemoSeedModal modal = new DemoSeedModal(this);
            if (modal.ShowDialog() != true) return;

            SetBusy(true, "Seeding University Demonstration dataset...", true);
            try
            {
                if (!await EnsureAllPrerequisitesAsync(false)) return;
                string nodePath = EnvironmentHelper.FindNodeExe();
                Dictionary<string, string> env = new Dictionary<string, string>();
                env["ALLOW_DEMO_SEED"] = "true";
                env["DEMO_ADMIN_PASSWORD"] = modal.AdminPasswordValue;
                env["DEMO_USER_PASSWORD"] = modal.LearnerPasswordValue;

                AppendLog("Seeding classroom CS-DEMO-2026, exam EXAM-CS-MIDTERM, and demo accounts...");
                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --demo-seed",
                    _rootDir,
                    AppendLog,
                    env);

                if (code == 0)
                {
                    SetStepText("University demonstration dataset seeded successfully!");
                    ThemedNoticeModal.ShowInfo(
                        this,
                        "Demo Data Seeded",
                        "University Demo dataset seeded!\n\nAdmin: admin@quizapp.local (/login/admin)\nLearner: student@quizapp.local (/login/user)\nClassroom Code: CS-DEMO-2026\nActive Exam: EXAM-CS-MIDTERM",
                        NoticeTone.Success);
                }
                else
                {
                    SetStepText("Demo seed failed — inspect Activity Log.");
                }
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task HandleHealthCheckAsync()
        {
            SetBusy(true, "Querying live /api/health and multiplayer diagnostics...", true);
            try
            {
                await RefreshStatusAsync(false);
                string webBody = await EnvironmentHelper.FetchHttpBodyAsync("http://localhost:3000/api/health");
                string rtBody = await EnvironmentHelper.FetchHttpBodyAsync("http://localhost:4001/health");
                AppendLog("Web App (:3000/api/health): " + (webBody ?? "OFFLINE"));
                AppendLog("Realtime Server (:4001/health): " + (rtBody ?? "OFFLINE"));
                SetStepText(webBody != null ? "Health check passed — details logged below." : "QuizApp web server is currently offline.");
            }
            finally
            {
                SetBusy(false, null, false);
            }
        }

        private async Task CheckForUpdatesAsync(bool interactive)
        {
            if (interactive) SetStepText("Checking GitHub Releases for updates...");
            ReleaseCheckInfo info = await EnvironmentHelper.CheckLatestReleaseAsync(_rootDir);
            _latestReleaseInfo = info;

            if (!info.Ok)
            {
                if (interactive)
                {
                    AppendLog("Update check unavailable: " + (info.ErrorMessage ?? "offline"));
                    SetStepText("Unable to reach GitHub Releases.");
                    ThemedNoticeModal.ShowInfo(
                        this,
                        "Update Check Unavailable",
                        "Could not contact GitHub Releases right now.\nCheck your internet connection and try again.\n\nCurrent installed version: v" + info.CurrentVersion,
                        NoticeTone.Warning);
                }
                return;
            }

            if (info.UpdateAvailable)
            {
                AppendLog("New QuizApp release detected on GitHub: " + info.TagName + " (installed: v" + info.CurrentVersion + ").");
                Dispatcher.Invoke(delegate
                {
                    _updateBannerText.Text = "Update Available: QuizApp " + info.TagName + " is ready (installed: v" + info.CurrentVersion + "). Your database and .env are preserved.";
                    _updateBanner.Visibility = Visibility.Visible;
                });
                if (interactive)
                {
                    SetStepText("Update available: " + info.TagName);
                    bool go = ThemedNoticeModal.Ask(
                        this,
                        "Update Available (" + info.TagName + ")",
                        "QuizApp " + info.TagName + " is available on GitHub Releases (current: v" + info.CurrentVersion + ").\n\nInstall the update automatically now? Your .env secrets and PostgreSQL database will be preserved.",
                        NoticeTone.Info,
                        "Install Update",
                        "Later");
                    if (go) await HandleApplyUpdateAsync();
                }
            }
            else if (interactive)
            {
                AppendLog("QuizApp v" + info.CurrentVersion + " is up to date (latest release: " + info.TagName + ").");
                SetStepText("QuizApp v" + info.CurrentVersion + " is up to date.");
                ThemedNoticeModal.ShowInfo(
                    this,
                    "Up to Date",
                    "You are already running the latest release of QuizApp (v" + info.CurrentVersion + ").",
                    NoticeTone.Success);
            }
        }

        private async Task HandleApplyUpdateAsync()
        {
            if (_isBusy) return;
            ReleaseCheckInfo info = _latestReleaseInfo ?? await EnvironmentHelper.CheckLatestReleaseAsync(_rootDir);
            if (!info.Ok)
            {
                ThemedNoticeModal.ShowInfo(this, "Update Failed", "Could not contact GitHub Releases.", NoticeTone.Error);
                return;
            }

            SetBusy(true, "Updating QuizApp to " + info.TagName + " (preserving .env & database)...", true);
            try
            {
                string nodePath = EnvironmentHelper.FindNodeExe();
                if (string.IsNullOrEmpty(nodePath))
                {
                    ThemedNoticeModal.ShowInfo(this, "Node.js Required", "Node.js v20+ is required to run the update.", NoticeTone.Warning);
                    return;
                }

                AppendLog("Starting safe auto-update to " + info.TagName + "...");
                int code = await EnvironmentHelper.RunStreamingAsync(
                    nodePath,
                    "\"" + _launcherScript + "\" --update",
                    _rootDir,
                    AppendLog,
                    null);

                if (code != 0)
                {
                    SetStepText("Auto-update encountered an error — inspect Activity Log.");
                    ThemedNoticeModal.ShowInfo(
                        this,
                        "Update Incomplete",
                        "Automatic git/build update did not complete cleanly. Check the Activity Log or download QuizApp-Setup.exe from GitHub Releases.",
                        NoticeTone.Warning);
                    return;
                }

                // If release includes an updated QuizApp.exe binary, self-swap cleanly on relaunch
                bool selfSwap = false;
                if (!string.IsNullOrEmpty(info.LauncherExeAssetUrl))
                {
                    string currentExe = Process.GetCurrentProcess().MainModule.FileName;
                    string stagedExe = currentExe + ".new";
                    AppendLog("Downloading updated QuizApp.exe desktop binary from GitHub Release...");
                    if (await EnvironmentHelper.DownloadFileAsync(info.LauncherExeAssetUrl, stagedExe))
                    {
                        selfSwap = true;
                        AppendLog("Staged updated QuizApp.exe for automatic relaunch.");
                        string bat = Path.Combine(Path.GetTempPath(), "quizapp-self-update.cmd");
                        File.WriteAllText(
                            bat,
                            "@echo off\r\n" +
                            "timeout /t 2 /nobreak >nul\r\n" +
                            "move /y \"" + stagedExe + "\" \"" + currentExe + "\" >nul\r\n" +
                            "start \"\" \"" + currentExe + "\"\r\n" +
                            "del \"%~f0\"\r\n",
                            Encoding.ASCII);
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = "cmd.exe",
                            Arguments = "/c \"" + bat + "\"",
                            UseShellExecute = false,
                            CreateNoWindow = true
                        });
                    }
                }

                Dispatcher.Invoke(delegate { _updateBanner.Visibility = Visibility.Collapsed; });
                SetStepText("QuizApp successfully updated to " + info.TagName + "!");
                ThemedNoticeModal.ShowInfo(
                    this,
                    "Update Complete",
                    selfSwap
                        ? "QuizApp has been updated to " + info.TagName + ".\n\nThe Control Center will now restart with the updated binary."
                        : "QuizApp has been updated to " + info.TagName + " and rebuilt cleanly!\nClick Launch QuizApp to start the new version.",
                    NoticeTone.Success);

                if (selfSwap)
                {
                    Dispatcher.Invoke(delegate { Close(); });
                }
            }
            finally
            {
                SetBusy(false, null, false);
            }
            await RefreshStatusAsync(false);
        }

        private static void OpenUrl(string target)
        {
            try
            {
                Process.Start(new ProcessStartInfo { FileName = target, UseShellExecute = true });
            }
            catch
            {
                // Ignore shell launch error
            }
        }
    }

    public static class Program
    {
        [STAThread]
        public static int Main(string[] args)
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string scriptPath = Path.Combine(exeDir, Path.Combine("scripts", "launcher.mjs"));

            // Headless CLI mode when arguments are passed (e.g., --start --no-browser, --stop, --admin, --check-only)
            if (args != null && args.Length > 0)
            {
                return RunCliMode(exeDir, scriptPath, args);
            }

            // Single-instance protection for GUI mode: focus existing window instead of spawning duplicates
            bool createdNew;
            using (Mutex singleInstance = new Mutex(true, "Local\\QuizAppDesktopControlCenter", out createdNew))
            {
                if (!createdNew)
                {
                    NativeMethods.BringExistingWindowToFront("QuizApp Control Center");
                    return 0;
                }

                // Native WPF Desktop GUI mode on double-click
                Application app = new Application();
                app.ShutdownMode = ShutdownMode.OnMainWindowClose;

                if (!File.Exists(scriptPath))
                {
                    ThemedNoticeModal.ShowInfo(
                        null,
                        "QuizApp Launcher Error",
                        "Could not locate scripts\\launcher.mjs next to QuizApp.exe.\nKeep QuizApp.exe in the QuizApp project root folder.",
                        NoticeTone.Error);
                    return 1;
                }

                LauncherWindow window = new LauncherWindow(exeDir);
                app.Run(window);
                return 0;
            }
        }

        private static int RunCliMode(string exeDir, string scriptPath, string[] args)
        {
            if (!Console.IsOutputRedirected)
            {
                NativeMethods.AttachConsole(NativeMethods.ATTACH_PARENT_PROCESS);
            }
            try
            {
                if (!File.Exists(scriptPath))
                {
                    Console.Error.WriteLine("Error: scripts\\launcher.mjs not found next to QuizApp.exe.");
                    return 1;
                }

                string nodeExe = EnvironmentHelper.FindNodeExe();
                if (string.IsNullOrEmpty(nodeExe))
                {
                    Console.Error.WriteLine("Error: Node.js v20+ was not found. Double-click QuizApp.exe to install prerequisites automatically.");
                    return 1;
                }

                StringBuilder argBuilder = new StringBuilder();
                argBuilder.Append("\"").Append(scriptPath).Append("\"");
                for (int i = 0; i < args.Length; i++)
                {
                    argBuilder.Append(" ");
                    if (args[i].Contains(" ")) argBuilder.Append("\"").Append(args[i]).Append("\"");
                    else argBuilder.Append(args[i]);
                }

                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = nodeExe;
                psi.Arguments = argBuilder.ToString();
                psi.WorkingDirectory = exeDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;

                bool forwardStreams = Console.IsOutputRedirected;
                if (forwardStreams)
                {
                    psi.RedirectStandardOutput = true;
                    psi.RedirectStandardError = true;
                }

                using (Process proc = Process.Start(psi))
                {
                    if (proc == null)
                    {
                        Console.Error.WriteLine("Failed to launch Node.js.");
                        return 1;
                    }
                    if (forwardStreams)
                    {
                        proc.OutputDataReceived += delegate(object s, DataReceivedEventArgs e)
                        {
                            if (e.Data != null) Console.WriteLine(e.Data);
                        };
                        proc.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e)
                        {
                            if (e.Data != null) Console.Error.WriteLine(e.Data);
                        };
                        proc.BeginOutputReadLine();
                        proc.BeginErrorReadLine();
                    }
                    while (!proc.WaitForExit(250)) { }
                    if (forwardStreams)
                    {
                        Thread.Sleep(100);
                        try { proc.CancelOutputRead(); } catch { }
                        try { proc.CancelErrorRead(); } catch { }
                    }
                    return proc.ExitCode;
                }
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("QuizApp Launcher Error: " + ex.Message);
                return 1;
            }
        }
    }
}
