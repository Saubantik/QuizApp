using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using Microsoft.Win32;
using Path = System.IO.Path;

namespace QuizApp.Installer
{
    public static class NativeWin
    {
        public const int ATTACH_PARENT_PROCESS = -1;
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE_OLD = 19;
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;

        [DllImport("kernel32.dll", SetLastError = true)]
        public static extern bool AttachConsole(int dwProcessId);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        public static void EnableDarkTitleBar(Window window)
        {
            try
            {
                IntPtr hwnd = new WindowInteropHelper(window).Handle;
                if (hwnd == IntPtr.Zero) return;
                int dark = 1;
                if (DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int)) != 0)
                {
                    DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE_OLD, ref dark, sizeof(int));
                }
            }
            catch { }
        }
    }

    public static class SetupTheme
    {
        public static readonly SolidColorBrush BgCanvas = B("#0B1120");
        public static readonly SolidColorBrush BgSidebar = B("#0F172A");
        public static readonly SolidColorBrush BgCard = B("#111827");
        public static readonly SolidColorBrush BgInput = B("#0D1526");
        public static readonly SolidColorBrush BgTerminal = B("#070B14");
        public static readonly SolidColorBrush BorderSubtle = B("#1F2937");
        public static readonly SolidColorBrush BorderAccent = B("#1D4ED8");

        public static readonly SolidColorBrush TextPrimary = B("#F8FAFC");
        public static readonly SolidColorBrush TextSecondary = B("#94A3B8");
        public static readonly SolidColorBrush TextMuted = B("#64748B");

        public static readonly SolidColorBrush AccentBlue = B("#2563EB");
        public static readonly SolidColorBrush AccentBlueHover = B("#3B82F6");
        public static readonly SolidColorBrush AccentGreen = B("#059669");
        public static readonly SolidColorBrush AccentGreenHover = B("#10B981");
        public static readonly SolidColorBrush AccentRedBg = B("#3F151D");
        public static readonly SolidColorBrush AccentRedText = B("#FCA5A5");

        public static readonly SolidColorBrush PillBlueBg = B("#172554");
        public static readonly SolidColorBrush PillBlueText = B("#93C5FD");
        public static readonly SolidColorBrush PillGreenBg = B("#064E3B");
        public static readonly SolidColorBrush PillGreenText = B("#6EE7B7");
        public static readonly SolidColorBrush PillAmberBg = B("#451A03");
        public static readonly SolidColorBrush PillAmberText = B("#FCD34D");
        public static readonly SolidColorBrush PillGrayBg = B("#1E293B");
        public static readonly SolidColorBrush PillGrayText = B("#94A3B8");

        public static SolidColorBrush B(string hex)
        {
            SolidColorBrush br = (SolidColorBrush)(new BrushConverter().ConvertFrom(hex));
            br.Freeze();
            return br;
        }

        public static Button MakeButton(string text, SolidColorBrush bg, SolidColorBrush hoverBg, SolidColorBrush fg, SolidColorBrush border, double height, double fontSize, FontWeight weight)
        {
            Button btn = new Button
            {
                Content = text,
                Height = height,
                FontSize = fontSize,
                FontWeight = weight,
                FontFamily = new FontFamily("Segoe UI"),
                Foreground = fg,
                Background = bg,
                BorderBrush = border ?? Brushes.Transparent,
                BorderThickness = new Thickness(border != null ? 1 : 0),
                Padding = new Thickness(16, 0, 16, 0),
                Cursor = Cursors.Hand
            };

            ControlTemplate tpl = new ControlTemplate(typeof(Button));
            FrameworkElementFactory bd = new FrameworkElementFactory(typeof(Border));
            bd.Name = "BtnBorder";
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(8));
            bd.SetValue(Border.BackgroundProperty, new TemplateBindingExtension(Button.BackgroundProperty));
            bd.SetValue(Border.BorderBrushProperty, new TemplateBindingExtension(Button.BorderBrushProperty));
            bd.SetValue(Border.BorderThicknessProperty, new TemplateBindingExtension(Button.BorderThicknessProperty));

            FrameworkElementFactory cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            cp.SetValue(ContentPresenter.MarginProperty, new TemplateBindingExtension(Button.PaddingProperty));
            bd.AppendChild(cp);
            tpl.VisualTree = bd;

            Trigger hoverT = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            hoverT.Setters.Add(new Setter(Border.BackgroundProperty, hoverBg, "BtnBorder"));
            tpl.Triggers.Add(hoverT);

            Trigger disT = new Trigger { Property = UIElement.IsEnabledProperty, Value = false };
            disT.Setters.Add(new Setter(UIElement.OpacityProperty, 0.45));
            tpl.Triggers.Add(disT);

            btn.Template = tpl;
            return btn;
        }

        public static Border MakeBadge(string text, SolidColorBrush bg, SolidColorBrush fg)
        {
            Border b = new Border
            {
                CornerRadius = new CornerRadius(10),
                Background = bg,
                Padding = new Thickness(9, 2.5, 9, 2.5),
                VerticalAlignment = VerticalAlignment.Center
            };
            b.Child = new TextBlock
            {
                Text = text,
                FontSize = 10.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = fg
            };
            return b;
        }
    }

    public class ReleaseMetadata
    {
        public string TagName = "v1.3.0";
        public string Version = "1.3.0";
        public string PublishedDate = "2026";
        public string ReleaseUrl = "https://github.com/Saubantik/QuizApp/releases";
        public string ZipballUrl = "https://github.com/Saubantik/QuizApp/archive/refs/heads/main.zip";
        public string LauncherExeUrl;
        public bool FetchedFromGitHub;
    }

    public class MachineProbe
    {
        public bool GitReady;
        public string GitVersion;
        public bool NodeReady;
        public string NodeVersion;
        public bool DockerInstalled;
        public bool WingetAvailable;
        public bool ExistingInstallFound;
        public string ExistingVersion;
    }

    public static class SetupEngine
    {
        public const string InstallerVersion = "1.3.0";
        public const string RepoUrl = "https://github.com/Saubantik/QuizApp.git";
        public const string LatestApiUrl = "https://api.github.com/repos/Saubantik/QuizApp/releases/latest";
        public const string UninstallRegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\QuizApp";

        public static string DefaultInstallDir
        {
            get
            {
                return Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "QuizApp");
            }
        }

        public static void RefreshProcessPath()
        {
            try
            {
                string extra = @"C:\Program Files\Git\cmd;C:\Program Files\nodejs;C:\Program Files\Docker\Docker\resources\bin";
                string userP = Environment.GetEnvironmentVariable("PATH", EnvironmentVariableTarget.User) ?? "";
                string machP = Environment.GetEnvironmentVariable("PATH", EnvironmentVariableTarget.Machine) ?? "";
                string curP = Environment.GetEnvironmentVariable("PATH") ?? "";
                Environment.SetEnvironmentVariable("PATH", extra + ";" + userP + ";" + machP + ";" + curP, EnvironmentVariableTarget.Process);
            }
            catch { }
        }

        public static string FindExe(string exeName, string[] fallbacks)
        {
            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            string[] dirs = pathEnv.Split(new char[] { ';' }, StringSplitOptions.RemoveEmptyEntries);
            for (int i = 0; i < dirs.Length; i++)
            {
                try
                {
                    string c = Path.Combine(dirs[i].Trim(), exeName);
                    if (File.Exists(c)) return c;
                }
                catch { }
            }
            if (fallbacks != null)
            {
                for (int i = 0; i < fallbacks.Length; i++)
                {
                    try
                    {
                        string exp = Environment.ExpandEnvironmentVariables(fallbacks[i]);
                        if (File.Exists(exp)) return exp;
                    }
                    catch { }
                }
            }
            return null;
        }

        public static string FindGit()
        {
            return FindExe("git.exe", new string[] { @"C:\Program Files\Git\cmd\git.exe", @"%LOCALAPPDATA%\Programs\Git\cmd\git.exe" });
        }

        public static string FindNode()
        {
            return FindExe("node.exe", new string[] { @"C:\Program Files\nodejs\node.exe", @"%LOCALAPPDATA%\Programs\nodejs\node.exe" });
        }

        public static string FindNpm()
        {
            return FindExe("npm.cmd", new string[] { @"C:\Program Files\nodejs\npm.cmd", @"%LOCALAPPDATA%\Programs\nodejs\npm.cmd" });
        }

        public static string FindDocker()
        {
            return FindExe("docker.exe", new string[] { @"C:\Program Files\Docker\Docker\resources\bin\docker.exe" });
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
                if (onLog != null) onLog("Downloading official Docker Desktop Installer...");
                using (HttpClient dl = new HttpClient { Timeout = TimeSpan.FromMinutes(15) })
                {
                    dl.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-Setup/" + InstallerVersion);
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
                                            onProgress(30.0 + (15.0 * pct / 100.0), string.Format("Downloading Docker Desktop... {0}% ({1:F0} / {2:F0} MB)", pct, mbRead, mbTotal));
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

                if (onLog != null) onLog("Requesting Administrator approval (UAC) to install Docker Desktop cleanly...");
                if (onProgress != null) onProgress(45, "Approve Windows Administrator prompt to finish Docker Desktop setup...");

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
                            if (onLog != null) onLog("[WARN] Administrator prompt (UAC) for Docker Desktop was cancelled.");
                            return -1223;
                        }
                        if (onLog != null) onLog("[ERROR] Docker installer error: " + wex.Message);
                        return -1;
                    }
                });
            }
            catch (Exception ex)
            {
                if (onLog != null) onLog("[ERROR] Docker Desktop install failed: " + ex.Message);
                return -1;
            }
        }

        public static string FindWinget()
        {
            return FindExe("winget.exe", new string[] { @"%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe" });
        }

        public static string RunCapture(string exe, string args, string workDir, int timeoutMs, out int code)
        {
            code = -1;
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = exe,
                    Arguments = args,
                    WorkingDirectory = string.IsNullOrEmpty(workDir) ? Environment.CurrentDirectory : workDir,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };
                using (Process p = Process.Start(psi))
                {
                    if (p == null) return "";
                    StringBuilder sb = new StringBuilder();
                    p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e) { if (e.Data != null) sb.AppendLine(e.Data); };
                    p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e) { if (e.Data != null) sb.AppendLine(e.Data); };
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    if (!p.WaitForExit(timeoutMs))
                    {
                        try { p.Kill(); } catch { }
                        return sb.ToString();
                    }
                    p.WaitForExit();
                    code = p.ExitCode;
                    return sb.ToString().Trim();
                }
            }
            catch
            {
                return "";
            }
        }

        public static Task<int> RunStreamingAsync(string exe, string args, string workDir, Action<string> onLine)
        {
            return Task.Run(delegate()
            {
                try
                {
                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = exe,
                        Arguments = args,
                        WorkingDirectory = string.IsNullOrEmpty(workDir) ? Environment.CurrentDirectory : workDir,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true,
                        StandardOutputEncoding = Encoding.UTF8,
                        StandardErrorEncoding = Encoding.UTF8
                    };
                    using (Process p = Process.Start(psi))
                    {
                        if (p == null) return -1;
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
                        p.WaitForExit();
                        return p.ExitCode;
                    }
                }
                catch (Exception ex)
                {
                    if (onLine != null) onLine("[ERROR] " + ex.Message);
                    return -1;
                }
            });
        }

        public static async Task<ReleaseMetadata> FetchLatestReleaseAsync()
        {
            ReleaseMetadata meta = new ReleaseMetadata();
            try
            {
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                using (HttpClient http = new HttpClient { Timeout = TimeSpan.FromSeconds(8) })
                {
                    http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-Setup/" + InstallerVersion);
                    http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/vnd.github+json");
                    using (HttpResponseMessage res = await http.GetAsync(LatestApiUrl))
                    {
                        if (!res.IsSuccessStatusCode) return meta;
                        string json = await res.Content.ReadAsStringAsync();
                        Match tagM = Regex.Match(json, "\"tag_name\"\\s*:\\s*\"([^\"]+)\"");
                        if (tagM.Success)
                        {
                            meta.TagName = tagM.Groups[1].Value.Trim();
                            meta.Version = meta.TagName.TrimStart('v', 'V');
                            meta.ZipballUrl = "https://github.com/Saubantik/QuizApp/archive/refs/tags/" + meta.TagName + ".zip";
                        }
                        Match pubM = Regex.Match(json, "\"published_at\"\\s*:\\s*\"(\\d{4}-\\d{2}-\\d{2})");
                        if (pubM.Success) meta.PublishedDate = pubM.Groups[1].Value;

                        Match urlM = Regex.Match(json, "\"html_url\"\\s*:\\s*\"(https://github\\.com/Saubantik/QuizApp/releases/tag/[^\"]+)\"");
                        if (urlM.Success) meta.ReleaseUrl = urlM.Groups[1].Value;

                        Match exeM = Regex.Match(json, "\"browser_download_url\"\\s*:\\s*\"(https://[^\"]+/QuizApp\\.exe)\"");
                        if (exeM.Success) meta.LauncherExeUrl = exeM.Groups[1].Value;

                        meta.FetchedFromGitHub = true;
                    }
                }
            }
            catch { }
            return meta;
        }

        public static MachineProbe ProbeMachine(string targetDir)
        {
            RefreshProcessPath();
            MachineProbe p = new MachineProbe();

            string git = FindGit();
            if (!string.IsNullOrEmpty(git))
            {
                int c;
                string outStr = RunCapture(git, "--version", null, 3000, out c);
                if (c == 0)
                {
                    p.GitReady = true;
                    Match m = Regex.Match(outStr, @"(\d+\.\d+(\.\d+)?)");
                    p.GitVersion = m.Success ? m.Groups[1].Value : "Installed";
                }
            }

            string node = FindNode();
            if (!string.IsNullOrEmpty(node))
            {
                int c;
                string outStr = RunCapture(node, "-v", null, 3000, out c);
                Match m = Regex.Match(outStr, @"v(\d+)\.(\d+)\.(\d+)");
                if (c == 0 && m.Success)
                {
                    int major = int.Parse(m.Groups[1].Value);
                    p.NodeReady = major >= 20;
                    p.NodeVersion = m.Groups[0].Value;
                }
            }

            bool dockerBin = File.Exists(@"C:\Program Files\Docker\Docker\Docker Desktop.exe")
                || File.Exists(Environment.ExpandEnvironmentVariables(@"%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"));
            p.DockerInstalled = dockerBin && IsDockerDesktopRegistered();

            p.WingetAvailable = !string.IsNullOrEmpty(FindWinget());

            if (!string.IsNullOrEmpty(targetDir) && File.Exists(Path.Combine(targetDir, "package.json")))
            {
                p.ExistingInstallFound = true;
                try
                {
                    string vf = Path.Combine(targetDir, ".quizapp-version");
                    if (File.Exists(vf)) p.ExistingVersion = File.ReadAllText(vf).Trim();
                    else
                    {
                        Match vm = Regex.Match(File.ReadAllText(Path.Combine(targetDir, "package.json")), "\"version\"\\s*:\\s*\"([^\"]+)\"");
                        p.ExistingVersion = vm.Success ? vm.Groups[1].Value : "1.0.0";
                    }
                }
                catch { p.ExistingVersion = "Installed"; }
            }

            return p;
        }

        public static void EnsureSecureEnv(string targetDir, Action<string> log)
        {
            string envPath = Path.Combine(targetDir, ".env");
            string exPath = Path.Combine(targetDir, ".env.example");
            if (File.Exists(envPath))
            {
                log("Preserving existing .env configuration and secrets.");
                return;
            }
            if (!File.Exists(exPath)) return;

            byte[] rnd = new byte[32];
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create()) { rng.GetBytes(rnd); }
            StringBuilder hex = new StringBuilder(64);
            for (int i = 0; i < rnd.Length; i++) hex.Append(rnd[i].ToString("x2"));

            string content = File.ReadAllText(exPath, Encoding.UTF8)
                .Replace("REDIS_URL=\"\"", "REDIS_URL=\"redis://localhost:6379\"")
                .Replace("dev_only_change_me_to_a_long_random_64_char_secret_in_production", hex.ToString());
            File.WriteAllText(envPath, content, new UTF8Encoding(false));
            log("Generated fresh .env with cryptographically random 64-char SESSION_SECRET.");
        }

        public static void CreateShortcut(string shortcutPath, string targetExe, string arguments, string workDir, string iconPath, string description)
        {
            try
            {
                string dir = Path.GetDirectoryName(shortcutPath);
                if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                string ps =
                    "$ws = New-Object -ComObject WScript.Shell; " +
                    "$s = $ws.CreateShortcut('" + EscapePs(shortcutPath) + "'); " +
                    "$s.TargetPath = '" + EscapePs(targetExe) + "'; " +
                    (string.IsNullOrEmpty(arguments) ? "" : "$s.Arguments = '" + EscapePs(arguments) + "'; ") +
                    "$s.WorkingDirectory = '" + EscapePs(workDir) + "'; " +
                    (File.Exists(iconPath) ? "$s.IconLocation = '" + EscapePs(iconPath) + ",0'; " : "") +
                    "$s.Description = '" + EscapePs(description) + "'; " +
                    "$s.Save();";
                int c;
                RunCapture("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -Command \"" + ps + "\"", workDir, 10000, out c);
            }
            catch { }
        }

        private static string EscapePs(string s)
        {
            return (s ?? "").Replace("'", "''");
        }

        public static void RegisterUninstallEntry(string targetDir, string version, string uninstallerExe)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.CreateSubKey(UninstallRegKey))
                {
                    if (key == null) return;
                    key.SetValue("DisplayName", "QuizApp — Intelligent Quiz & Learning Management System");
                    key.SetValue("DisplayVersion", version);
                    key.SetValue("Publisher", "Saubantik Das & QuizApp Team");
                    key.SetValue("InstallLocation", targetDir);
                    key.SetValue("DisplayIcon", Path.Combine(targetDir, "QuizApp.exe"));
                    key.SetValue("UninstallString", "\"" + uninstallerExe + "\" --uninstall --install-dir \"" + targetDir + "\"");
                    key.SetValue("URLInfoAbout", "https://github.com/Saubantik/QuizApp");
                    key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                }
            }
            catch { }
        }

        public static void RemoveUninstallEntry()
        {
            try { Registry.CurrentUser.DeleteSubKeyTree(UninstallRegKey, false); } catch { }
        }

        public static async Task<bool> DownloadAndExtractZipAsync(string zipUrl, string targetDir, Action<string> log)
        {
            string tempZip = Path.Combine(Path.GetTempPath(), "quizapp-release-" + Guid.NewGuid().ToString("N") + ".zip");
            string tempExtract = Path.Combine(Path.GetTempPath(), "quizapp-extract-" + Guid.NewGuid().ToString("N"));
            try
            {
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                log("Downloading QuizApp release archive from GitHub...");
                using (HttpClient http = new HttpClient { Timeout = TimeSpan.FromMinutes(5) })
                {
                    http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-Setup/" + InstallerVersion);
                    byte[] data = await http.GetByteArrayAsync(zipUrl);
                    File.WriteAllBytes(tempZip, data);
                }
                log("Extracting release files (" + (new FileInfo(tempZip).Length / 1024) + " KB)...");
                ZipFile.ExtractToDirectory(tempZip, tempExtract);
                string[] topDirs = Directory.GetDirectories(tempExtract);
                string srcRoot = topDirs.Length == 1 ? topDirs[0] : tempExtract;

                CopyDirectoryPreservingUserFiles(srcRoot, targetDir);
                return true;
            }
            catch (Exception ex)
            {
                log("[ERROR] Release download failed: " + ex.Message);
                return false;
            }
            finally
            {
                try { if (File.Exists(tempZip)) File.Delete(tempZip); } catch { }
                try { if (Directory.Exists(tempExtract)) Directory.Delete(tempExtract, true); } catch { }
            }
        }

        private static void CopyDirectoryPreservingUserFiles(string sourceDir, string destDir)
        {
            Directory.CreateDirectory(destDir);
            string[] files = Directory.GetFiles(sourceDir);
            for (int i = 0; i < files.Length; i++)
            {
                string name = Path.GetFileName(files[i]);
                if (name.Equals(".env", StringComparison.OrdinalIgnoreCase) && File.Exists(Path.Combine(destDir, name)))
                {
                    continue;
                }
                File.Copy(files[i], Path.Combine(destDir, name), true);
            }
            string[] subDirs = Directory.GetDirectories(sourceDir);
            for (int i = 0; i < subDirs.Length; i++)
            {
                string name = Path.GetFileName(subDirs[i]);
                if (name.Equals("node_modules", StringComparison.OrdinalIgnoreCase) || name.Equals(".next", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }
                CopyDirectoryPreservingUserFiles(subDirs[i], Path.Combine(destDir, name));
            }
        }
    }

    public class SetupWizardWindow : Window
    {
        private int _stepIndex;
        private bool _isBusy;
        private ReleaseMetadata _release = new ReleaseMetadata();
        private MachineProbe _probe = new MachineProbe();

        // Sidebar step badges
        private readonly Border[] _stepCircles = new Border[4];
        private readonly TextBlock[] _stepLabels = new TextBlock[4];
        private TextBlock _sideVerText;
        private TextBlock _sideModeText;

        // Stage container & 4 step panels
        private readonly Border[] _stepPanels = new Border[4];

        // Step 0 (Welcome)
        private TextBlock _welcomeTitle;
        private TextBlock _welcomeSub;
        private TextBlock _releaseBannerText;
        private Border _badgeGit;
        private Border _badgeNode;
        private Border _badgeDocker;
        private Border _badgeWinget;

        // Step 1 (Options)
        private TextBox _pathBox;
        private CheckBox _chkAutoPrereqs;
        private CheckBox _chkDesktop;
        private CheckBox _chkStartMenu;
        private CheckBox _chkRegisterApp;
        private TextBlock _upgradeHint;

        // Step 2 (Progress)
        private TextBlock _progressTitle;
        private TextBlock _progressSub;
        private ProgressBar _progressBar;
        private TextBox _logBox;

        // Step 3 (Done)
        private TextBlock _doneSummary;

        // Footer Buttons
        private Button _backBtn;
        private Button _nextBtn;
        private Button _cancelBtn;

        public SetupWizardWindow(string initialInstallDir)
        {
            Title = "QuizApp Setup Wizard (v" + SetupEngine.InstallerVersion + ")";
            Width = 800;
            Height = 560;
            ResizeMode = ResizeMode.CanMinimize;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            Background = SetupTheme.BgCanvas;
            Foreground = SetupTheme.TextPrimary;
            FontFamily = new FontFamily("Segoe UI");

            ApplyDarkScrollBarTheme();
            SourceInitialized += delegate { NativeWin.EnableDarkTitleBar(this); };

            BuildUi(string.IsNullOrWhiteSpace(initialInstallDir) ? SetupEngine.DefaultInstallDir : initialInstallDir);

            Loaded += async delegate
            {
                await RefreshProbeAndReleaseAsync();
            };
        }

        private static BitmapImage LoadEmbeddedBrandLogo()
        {
            try
            {
                using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("QuizApp.IconPng"))
                {
                    if (s == null) return null;
                    BitmapImage bmp = new BitmapImage();
                    bmp.BeginInit();
                    bmp.StreamSource = s;
                    bmp.CacheOption = BitmapCacheOption.OnLoad;
                    bmp.EndInit();
                    bmp.Freeze();
                    return bmp;
                }
            }
            catch
            {
                return null;
            }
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
                    "  <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ScrollBar'>" +
                    "    <Grid Background='Transparent'><Track Name='PART_Track' IsDirectionReversed='True'><Track.Thumb><Thumb>" +
                    "      <Thumb.Template><ControlTemplate TargetType='Thumb'><Border CornerRadius='4' Margin='1,0,1,0' Background='#334155'/></ControlTemplate></Thumb.Template>" +
                    "    </Thumb></Track.Thumb></Grid></ControlTemplate></Setter.Value></Setter></Style>";
                Resources.Add(typeof(ScrollBar), (Style)System.Windows.Markup.XamlReader.Parse(xaml));
            }
            catch { }
        }

        private void BuildUi(string initialDir)
        {
            Grid root = new Grid { Background = SetupTheme.BgCanvas };
            root.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(225) });
            root.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

            // ================= LEFT SIDEBAR =================
            Border sidebar = new Border
            {
                Background = SetupTheme.BgSidebar,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(0, 0, 1, 0),
                Padding = new Thickness(20, 22, 20, 18)
            };
            DockPanel sideDock = new DockPanel();

            // Brand header
            StackPanel brandStack = new StackPanel { Margin = new Thickness(0, 0, 0, 24) };
            StackPanel brandRow = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            Border qLogo = new Border
            {
                Width = 38,
                Height = 38,
                CornerRadius = new CornerRadius(9),
                Background = SetupTheme.AccentBlue,
                Margin = new Thickness(0, 0, 11, 0),
                ClipToBounds = true
            };
            BitmapImage embeddedLogo = LoadEmbeddedBrandLogo();
            if (embeddedLogo != null)
            {
                qLogo.Background = Brushes.Transparent;
                qLogo.Child = new Image { Source = embeddedLogo, Stretch = Stretch.UniformToFill };
            }
            else
            {
                qLogo.Child = new TextBlock
                {
                    Text = "Q",
                    FontSize = 19,
                    FontWeight = FontWeights.Bold,
                    Foreground = Brushes.White,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center
                };
            }
            brandRow.Children.Add(qLogo);
            StackPanel brandTxt = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            brandTxt.Children.Add(new TextBlock { Text = "QuizApp Setup", FontSize = 15.5, FontWeight = FontWeights.Bold, Foreground = SetupTheme.TextPrimary });
            brandTxt.Children.Add(new TextBlock { Text = "Auto-Updating Installer", FontSize = 11, Foreground = SetupTheme.TextSecondary });
            brandRow.Children.Add(brandTxt);
            brandStack.Children.Add(brandRow);
            DockPanel.SetDock(brandStack, Dock.Top);
            sideDock.Children.Add(brandStack);

            // Bottom version info card
            Border sideInfo = new Border
            {
                Background = SetupTheme.BgCard,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(12, 10, 12, 10)
            };
            StackPanel infoStack = new StackPanel();
            _sideVerText = new TextBlock { Text = "Release: v" + SetupEngine.InstallerVersion, FontSize = 11.5, FontWeight = FontWeights.SemiBold, Foreground = SetupTheme.PillBlueText };
            _sideModeText = new TextBlock { Text = "Mode: Checking...", FontSize = 11, Foreground = SetupTheme.TextSecondary, Margin = new Thickness(0, 3, 0, 0) };
            infoStack.Children.Add(_sideVerText);
            infoStack.Children.Add(_sideModeText);
            sideInfo.Child = infoStack;
            DockPanel.SetDock(sideInfo, Dock.Bottom);
            sideDock.Children.Add(sideInfo);

            // Vertical Step Rail
            StackPanel stepsRail = new StackPanel();
            string[] names = new string[] { "Welcome & Release", "Install Options", "Installing QuizApp", "Ready to Launch" };
            for (int i = 0; i < 4; i++)
            {
                StackPanel row = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 0, 16), VerticalAlignment = VerticalAlignment.Center };
                Border circle = new Border
                {
                    Width = 26,
                    Height = 26,
                    CornerRadius = new CornerRadius(13),
                    Background = SetupTheme.PillGrayBg,
                    Margin = new Thickness(0, 0, 11, 0)
                };
                circle.Child = new TextBlock
                {
                    Text = (i + 1).ToString(),
                    FontSize = 11.5,
                    FontWeight = FontWeights.Bold,
                    Foreground = SetupTheme.TextSecondary,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center
                };
                TextBlock lbl = new TextBlock
                {
                    Text = names[i],
                    FontSize = 12.5,
                    FontWeight = FontWeights.Medium,
                    Foreground = SetupTheme.TextSecondary,
                    VerticalAlignment = VerticalAlignment.Center
                };
                _stepCircles[i] = circle;
                _stepLabels[i] = lbl;
                row.Children.Add(circle);
                row.Children.Add(lbl);
                stepsRail.Children.Add(row);
            }
            sideDock.Children.Add(stepsRail);
            sidebar.Child = sideDock;
            Grid.SetColumn(sidebar, 0);
            root.Children.Add(sidebar);

            // ================= RIGHT MAIN STAGE =================
            Grid right = new Grid();
            right.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            right.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

            Grid stageHost = new Grid { Margin = new Thickness(26, 22, 26, 14) };
            _stepPanels[0] = BuildWelcomePanel();
            _stepPanels[1] = BuildOptionsPanel(initialDir);
            _stepPanels[2] = BuildProgressPanel();
            _stepPanels[3] = BuildDonePanel();
            for (int i = 0; i < 4; i++) stageHost.Children.Add(_stepPanels[i]);
            Grid.SetRow(stageHost, 0);
            right.Children.Add(stageHost);

            // Footer Bar
            Border footer = new Border
            {
                Background = SetupTheme.BgSidebar,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(0, 1, 0, 0),
                Padding = new Thickness(24, 12, 24, 12)
            };
            Grid fGrid = new Grid();
            fGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            fGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            _cancelBtn = SetupTheme.MakeButton("Cancel", SetupTheme.BgCard, SetupTheme.BorderSubtle, SetupTheme.TextSecondary, SetupTheme.BorderSubtle, 36, 12, FontWeights.Medium);
            _cancelBtn.HorizontalAlignment = HorizontalAlignment.Left;
            _cancelBtn.Click += delegate { if (!_isBusy) Close(); };
            Grid.SetColumn(_cancelBtn, 0);
            fGrid.Children.Add(_cancelBtn);

            StackPanel navBtns = new StackPanel { Orientation = Orientation.Horizontal };
            _backBtn = SetupTheme.MakeButton("Back", SetupTheme.BgCard, SetupTheme.BorderSubtle, SetupTheme.TextPrimary, SetupTheme.BorderSubtle, 36, 12, FontWeights.Medium);
            _backBtn.Margin = new Thickness(0, 0, 10, 0);
            _backBtn.Click += delegate { if (!_isBusy && _stepIndex > 0 && _stepIndex < 2) ShowStep(_stepIndex - 1); };

            _nextBtn = SetupTheme.MakeButton("Continue", SetupTheme.AccentBlue, SetupTheme.AccentBlueHover, Brushes.White, null, 36, 12.5, FontWeights.SemiBold);
            _nextBtn.MinWidth = 148;
            _nextBtn.Click += async delegate { await OnNextClickedAsync(); };

            navBtns.Children.Add(_backBtn);
            navBtns.Children.Add(_nextBtn);
            Grid.SetColumn(navBtns, 1);
            fGrid.Children.Add(navBtns);
            footer.Child = fGrid;
            Grid.SetRow(footer, 1);
            right.Children.Add(footer);

            Grid.SetColumn(right, 1);
            root.Children.Add(right);
            Content = root;

            ShowStep(0);
        }

        private Border BuildWelcomePanel()
        {
            Border wrap = new Border();
            StackPanel sp = new StackPanel();

            _welcomeTitle = new TextBlock { Text = "Install QuizApp", FontSize = 22, FontWeight = FontWeights.Bold, Foreground = SetupTheme.TextPrimary };
            _welcomeSub = new TextBlock
            {
                Text = "Full-Stack Intelligent Quiz, Examination & Learning Management System with 1,023 curated questions, Learner & Administrator portals, real-time multiplayer, and built-in GitHub auto-updates.",
                FontSize = 12.5,
                Foreground = SetupTheme.TextSecondary,
                TextWrapping = TextWrapping.Wrap,
                LineHeight = 19,
                Margin = new Thickness(0, 8, 0, 16)
            };
            sp.Children.Add(_welcomeTitle);
            sp.Children.Add(_welcomeSub);

            // Live Release Info Banner
            Border relCard = new Border
            {
                Background = SetupTheme.PillBlueBg,
                BorderBrush = SetupTheme.BorderAccent,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(14, 11, 14, 11),
                Margin = new Thickness(0, 0, 0, 16)
            };
            _releaseBannerText = new TextBlock
            {
                Text = "Checking GitHub Releases (Saubantik/QuizApp) for the latest official version...",
                FontSize = 12,
                Foreground = SetupTheme.PillBlueText,
                TextWrapping = TextWrapping.Wrap
            };
            relCard.Child = _releaseBannerText;
            sp.Children.Add(relCard);

            // System Prerequisite Readiness Card
            Border prereqCard = new Border
            {
                Background = SetupTheme.BgCard,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(16, 14, 16, 14)
            };
            StackPanel pStack = new StackPanel();
            pStack.Children.Add(new TextBlock
            {
                Text = "Automatic Prerequisite Detection",
                FontSize = 13,
                FontWeight = FontWeights.SemiBold,
                Foreground = SetupTheme.TextPrimary,
                Margin = new Thickness(0, 0, 0, 10)
            });

            _badgeGit = SetupTheme.MakeBadge("Checking...", SetupTheme.PillGrayBg, SetupTheme.PillGrayText);
            _badgeNode = SetupTheme.MakeBadge("Checking...", SetupTheme.PillGrayBg, SetupTheme.PillGrayText);
            _badgeDocker = SetupTheme.MakeBadge("Checking...", SetupTheme.PillGrayBg, SetupTheme.PillGrayText);
            _badgeWinget = SetupTheme.MakeBadge("Checking...", SetupTheme.PillGrayBg, SetupTheme.PillGrayText);

            pStack.Children.Add(MakePrereqLine("Git Version Control", "Clones & auto-updates releases cleanly", _badgeGit));
            pStack.Children.Add(MakePrereqLine("Node.js v20+ LTS", "Runs Next.js 15 & Socket.IO servers", _badgeNode));
            pStack.Children.Add(MakePrereqLine("Docker Desktop", "Runs PostgreSQL 16 & Redis 7 locally", _badgeDocker));
            pStack.Children.Add(MakePrereqLine("Windows winget", "Auto-installs any missing tools hands-free", _badgeWinget));

            prereqCard.Child = pStack;
            sp.Children.Add(prereqCard);

            wrap.Child = sp;
            return wrap;
        }

        private static Grid MakePrereqLine(string title, string sub, Border badge)
        {
            Grid g = new Grid { Margin = new Thickness(0, 0, 0, 9) };
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel txt = new StackPanel();
            txt.Children.Add(new TextBlock { Text = title, FontSize = 12.2, FontWeight = FontWeights.SemiBold, Foreground = SetupTheme.TextPrimary });
            txt.Children.Add(new TextBlock { Text = sub, FontSize = 11, Foreground = SetupTheme.TextMuted });
            Grid.SetColumn(txt, 0);
            g.Children.Add(txt);

            Grid.SetColumn(badge, 1);
            g.Children.Add(badge);
            return g;
        }

        private Border BuildOptionsPanel(string initialDir)
        {
            Border wrap = new Border();
            StackPanel sp = new StackPanel();

            sp.Children.Add(new TextBlock { Text = "Installation Options", FontSize = 20, FontWeight = FontWeights.Bold, Foreground = SetupTheme.TextPrimary });
            sp.Children.Add(new TextBlock
            {
                Text = "Choose where QuizApp should be installed (per-user — no administrator password required) and select shortcuts.",
                FontSize = 12,
                Foreground = SetupTheme.TextSecondary,
                TextWrapping = TextWrapping.Wrap,
                Margin = new Thickness(0, 6, 0, 16)
            });

            // Destination Folder Card
            Border dirCard = new Border
            {
                Background = SetupTheme.BgCard,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(14, 12, 14, 12),
                Margin = new Thickness(0, 0, 0, 14)
            };
            StackPanel dStack = new StackPanel();
            dStack.Children.Add(new TextBlock { Text = "Destination Folder", FontSize = 12, FontWeight = FontWeights.SemiBold, Foreground = SetupTheme.TextPrimary, Margin = new Thickness(0, 0, 0, 7) });
            Grid pathRow = new Grid();
            pathRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            pathRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(10) });
            pathRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            _pathBox = new TextBox
            {
                Text = initialDir,
                Height = 34,
                Background = SetupTheme.BgInput,
                Foreground = SetupTheme.TextPrimary,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                Padding = new Thickness(10, 6, 10, 6),
                FontSize = 12,
                CaretBrush = Brushes.White
            };
            Grid.SetColumn(_pathBox, 0);
            pathRow.Children.Add(_pathBox);

            Button browseBtn = SetupTheme.MakeButton("Browse...", SetupTheme.BgSidebar, SetupTheme.BorderSubtle, SetupTheme.TextPrimary, SetupTheme.BorderSubtle, 34, 12, FontWeights.Medium);
            browseBtn.Click += delegate
            {
                using (System.Windows.Forms.FolderBrowserDialog dlg = new System.Windows.Forms.FolderBrowserDialog())
                {
                    dlg.Description = "Select QuizApp installation folder";
                    dlg.SelectedPath = Directory.Exists(_pathBox.Text) ? _pathBox.Text : Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                    if (dlg.ShowDialog() == System.Windows.Forms.DialogResult.OK && !string.IsNullOrWhiteSpace(dlg.SelectedPath))
                    {
                        _pathBox.Text = dlg.SelectedPath;
                        UpdateModeFromPath();
                    }
                }
            };
            Grid.SetColumn(browseBtn, 2);
            pathRow.Children.Add(browseBtn);
            dStack.Children.Add(pathRow);

            _upgradeHint = new TextBlock
            {
                Text = "Existing .env secrets and PostgreSQL database volumes are preserved automatically on upgrade.",
                FontSize = 11,
                Foreground = SetupTheme.PillGreenText,
                Margin = new Thickness(0, 8, 0, 0),
                TextWrapping = TextWrapping.Wrap
            };
            dStack.Children.Add(_upgradeHint);
            dirCard.Child = dStack;
            sp.Children.Add(dirCard);

            // Checkboxes Card
            Border optCard = new Border
            {
                Background = SetupTheme.BgCard,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(16, 14, 16, 10)
            };
            StackPanel cStack = new StackPanel();
            _chkAutoPrereqs = MakeCheck("Automatically install missing Git, Node.js LTS, and Docker Desktop via winget", true);
            _chkDesktop = MakeCheck("Create Desktop shortcut (QuizApp Control Center)", true);
            _chkStartMenu = MakeCheck("Create Start Menu folder (QuizApp + Uninstall QuizApp)", true);
            _chkRegisterApp = MakeCheck("Register in Windows Installed Apps for one-click uninstall", true);
            cStack.Children.Add(_chkAutoPrereqs);
            cStack.Children.Add(_chkDesktop);
            cStack.Children.Add(_chkStartMenu);
            cStack.Children.Add(_chkRegisterApp);
            optCard.Child = cStack;
            sp.Children.Add(optCard);

            wrap.Child = sp;
            return wrap;
        }

        private static CheckBox MakeCheck(string label, bool isChecked)
        {
            return new CheckBox
            {
                Content = new TextBlock { Text = label, Foreground = SetupTheme.TextPrimary, FontSize = 12.2, TextWrapping = TextWrapping.Wrap },
                IsChecked = isChecked,
                Margin = new Thickness(0, 0, 0, 11),
                Cursor = Cursors.Hand
            };
        }

        private Border BuildProgressPanel()
        {
            Border wrap = new Border();
            DockPanel dp = new DockPanel();

            StackPanel top = new StackPanel { Margin = new Thickness(0, 0, 0, 12) };
            _progressTitle = new TextBlock { Text = "Installing QuizApp...", FontSize = 19, FontWeight = FontWeights.Bold, Foreground = SetupTheme.TextPrimary };
            _progressSub = new TextBlock { Text = "Preparing installation pipeline...", FontSize = 12, Foreground = SetupTheme.TextSecondary, Margin = new Thickness(0, 5, 0, 10) };
            _progressBar = new ProgressBar
            {
                Height = 7,
                Minimum = 0,
                Maximum = 100,
                Value = 5,
                Background = SetupTheme.PillGrayBg,
                Foreground = SetupTheme.AccentBlueHover,
                BorderThickness = new Thickness(0)
            };
            top.Children.Add(_progressTitle);
            top.Children.Add(_progressSub);
            top.Children.Add(_progressBar);
            DockPanel.SetDock(top, Dock.Top);
            dp.Children.Add(top);

            Border logBorder = new Border
            {
                Background = SetupTheme.BgTerminal,
                BorderBrush = SetupTheme.BorderSubtle,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(12, 10, 12, 10)
            };
            _logBox = new TextBox
            {
                IsReadOnly = true,
                Background = Brushes.Transparent,
                BorderThickness = new Thickness(0),
                Foreground = SetupTheme.B("#CBD5E1"),
                FontFamily = new FontFamily("Cascadia Mono, Consolas, Courier New"),
                FontSize = 11.2,
                TextWrapping = TextWrapping.Wrap,
                VerticalScrollBarVisibility = ScrollBarVisibility.Auto
            };
            logBorder.Child = _logBox;
            dp.Children.Add(logBorder);

            wrap.Child = dp;
            return wrap;
        }

        private Border BuildDonePanel()
        {
            Border wrap = new Border();
            StackPanel sp = new StackPanel { VerticalAlignment = VerticalAlignment.Center };

            Border okCircle = new Border
            {
                Width = 54,
                Height = 54,
                CornerRadius = new CornerRadius(27),
                Background = SetupTheme.PillGreenBg,
                BorderBrush = SetupTheme.AccentGreenHover,
                BorderThickness = new Thickness(1.5),
                HorizontalAlignment = HorizontalAlignment.Left,
                Margin = new Thickness(0, 0, 0, 14)
            };
            okCircle.Child = new TextBlock
            {
                Text = "✓",
                FontSize = 26,
                FontWeight = FontWeights.Bold,
                Foreground = SetupTheme.PillGreenText,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center
            };
            sp.Children.Add(okCircle);

            sp.Children.Add(new TextBlock { Text = "QuizApp is Ready!", FontSize = 23, FontWeight = FontWeights.Bold, Foreground = SetupTheme.TextPrimary });
            _doneSummary = new TextBlock
            {
                Text = "QuizApp has been installed cleanly with Desktop & Start Menu shortcuts.",
                FontSize = 12.5,
                Foreground = SetupTheme.TextSecondary,
                TextWrapping = TextWrapping.Wrap,
                LineHeight = 20,
                Margin = new Thickness(0, 8, 0, 20)
            };
            sp.Children.Add(_doneSummary);

            StackPanel btnRow = new StackPanel { Orientation = Orientation.Horizontal };
            Button openFolder = SetupTheme.MakeButton("Open Install Folder", SetupTheme.BgCard, SetupTheme.BorderSubtle, SetupTheme.TextPrimary, SetupTheme.BorderSubtle, 38, 12.2, FontWeights.Medium);
            openFolder.Click += delegate
            {
                try { Process.Start(new ProcessStartInfo { FileName = _pathBox.Text.Trim(), UseShellExecute = true }); } catch { }
            };
            btnRow.Children.Add(openFolder);
            sp.Children.Add(btnRow);

            wrap.Child = sp;
            return wrap;
        }

        private void ShowStep(int idx)
        {
            _stepIndex = idx;
            for (int i = 0; i < 4; i++)
            {
                _stepPanels[i].Visibility = (i == idx) ? Visibility.Visible : Visibility.Collapsed;
                if (i < idx)
                {
                    _stepCircles[i].Background = SetupTheme.PillGreenBg;
                    ((TextBlock)_stepCircles[i].Child).Text = "✓";
                    ((TextBlock)_stepCircles[i].Child).Foreground = SetupTheme.PillGreenText;
                    _stepLabels[i].Foreground = SetupTheme.PillGreenText;
                    _stepLabels[i].FontWeight = FontWeights.SemiBold;
                }
                else if (i == idx)
                {
                    _stepCircles[i].Background = SetupTheme.AccentBlue;
                    ((TextBlock)_stepCircles[i].Child).Text = (i + 1).ToString();
                    ((TextBlock)_stepCircles[i].Child).Foreground = Brushes.White;
                    _stepLabels[i].Foreground = SetupTheme.TextPrimary;
                    _stepLabels[i].FontWeight = FontWeights.Bold;
                }
                else
                {
                    _stepCircles[i].Background = SetupTheme.PillGrayBg;
                    ((TextBlock)_stepCircles[i].Child).Text = (i + 1).ToString();
                    ((TextBlock)_stepCircles[i].Child).Foreground = SetupTheme.TextMuted;
                    _stepLabels[i].Foreground = SetupTheme.TextMuted;
                    _stepLabels[i].FontWeight = FontWeights.Medium;
                }
            }

            _backBtn.Visibility = (idx == 1) ? Visibility.Visible : Visibility.Collapsed;
            _cancelBtn.Visibility = (idx == 3) ? Visibility.Collapsed : Visibility.Visible;

            if (idx == 0) _nextBtn.Content = "Continue →";
            else if (idx == 1) _nextBtn.Content = _probe.ExistingInstallFound ? "Upgrade QuizApp" : "Install QuizApp";
            else if (idx == 2) _nextBtn.Content = "Installing...";
            else
            {
                _nextBtn.Content = "Launch QuizApp Now";
                _nextBtn.Background = SetupTheme.AccentGreen;
            }
        }

        private Action<string> CreateWingetLogHandler(string label, double startPct, double spanPct)
        {
            int lastMilestone = -1;
            return delegate(string rawLine)
            {
                if (string.IsNullOrWhiteSpace(rawLine)) return;
                string cleaned = Regex.Replace(rawLine, @"\x1B\[[0-9;?]*[A-Za-z]", "").Trim();
                if (cleaned.Length == 0) return;

                // Ignore single-character spinner frames (- \ | /) and pure block characters
                if (cleaned.Length <= 2 && (cleaned == "-" || cleaned == "\\" || cleaned == "|" || cleaned == "/")) return;

                // Detect winget Unicode block progress bars (e.g., "██████ 47%" or "262 MB / 558 MB")
                bool isProgressBar = cleaned.IndexOf('\u2588') >= 0 || cleaned.IndexOf('\u2592') >= 0
                    || cleaned.IndexOf('\u2591') >= 0 || cleaned.IndexOf('\u2593') >= 0
                    || Regex.IsMatch(cleaned, @"^\s*\d+(\.\d+)?\s*(KB|MB|GB)\s*/\s*\d+", RegexOptions.IgnoreCase);

                Match pctMatch = Regex.Match(cleaned, @"(\d{1,3})\s*%");
                Match sizeMatch = Regex.Match(cleaned, @"(\d+(\.\d+)?\s*(?:KB|MB|GB)\s*/\s*\d+(\.\d+)?\s*(?:KB|MB|GB))", RegexOptions.IgnoreCase);

                if (isProgressBar || pctMatch.Success || sizeMatch.Success)
                {
                    if (pctMatch.Success)
                    {
                        int pct;
                        if (int.TryParse(pctMatch.Groups[1].Value, out pct) && pct >= 0 && pct <= 100)
                        {
                            double barVal = startPct + (spanPct * pct / 100.0);
                            string detail = sizeMatch.Success ? " (" + sizeMatch.Groups[1].Value + ")" : "";
                            SetProgress(barVal, "Downloading " + label + "... " + pct + "%" + detail, false);
                            int milestone = (pct / 25) * 25;
                            if (milestone >= 25 && milestone > lastMilestone)
                            {
                                lastMilestone = milestone;
                                AppendLog(label + " download progress: " + pct + "%" + detail);
                            }
                            return;
                        }
                    }
                    if (sizeMatch.Success)
                    {
                        SetProgress(startPct + spanPct * 0.5, "Downloading " + label + " (" + sizeMatch.Groups[1].Value + ")...", true);
                    }
                    return;
                }

                // Log meaningful human-readable winget status lines only
                AppendLog(cleaned);
            };
        }

        private void AppendLog(string msg)
        {
            if (string.IsNullOrWhiteSpace(msg)) return;
            string line = "[" + DateTime.Now.ToString("HH:mm:ss") + "] " + msg.TrimEnd();
            Dispatcher.BeginInvoke(new Action(delegate()
            {
                _logBox.AppendText(line + Environment.NewLine);
                _logBox.ScrollToEnd();
            }));
        }

        private void SetProgress(double pct, string subtitle, bool indeterminate)
        {
            Dispatcher.BeginInvoke(new Action(delegate()
            {
                _progressBar.IsIndeterminate = indeterminate;
                if (!indeterminate) _progressBar.Value = pct;
                if (!string.IsNullOrEmpty(subtitle)) _progressSub.Text = subtitle;
            }));
        }

        private async Task RefreshProbeAndReleaseAsync()
        {
            string targetDir = _pathBox.Text.Trim();
            Task<ReleaseMetadata> relTask = SetupEngine.FetchLatestReleaseAsync();
            Task<MachineProbe> probeTask = Task.Run(delegate() { return SetupEngine.ProbeMachine(targetDir); });
            await Task.WhenAll(relTask, probeTask);

            _release = relTask.Result;
            _probe = probeTask.Result;

            _sideVerText.Text = "Release: " + _release.TagName;
            _sideModeText.Text = _probe.ExistingInstallFound ? "Mode: Upgrade (v" + _probe.ExistingVersion + ")" : "Mode: Fresh Install";
            _welcomeTitle.Text = _probe.ExistingInstallFound
                ? "Upgrade QuizApp to " + _release.TagName
                : "Install QuizApp " + _release.TagName;
            _releaseBannerText.Text = _release.FetchedFromGitHub
                ? "Connected to GitHub Releases · Latest official build: " + _release.TagName + " (Published " + _release.PublishedDate + "). Auto-updates are enabled after installation."
                : "Offline / Direct Mode · Installing QuizApp " + _release.TagName + " from github.com/Saubantik/QuizApp.";

            SetBadge(_badgeGit, _probe.GitReady ? "Git " + _probe.GitVersion : "Will Auto-Install", _probe.GitReady);
            SetBadge(_badgeNode, _probe.NodeReady ? "Node " + _probe.NodeVersion : "Will Auto-Install", _probe.NodeReady);
            SetBadge(_badgeDocker, _probe.DockerInstalled ? "Installed" : "Will Auto-Install", _probe.DockerInstalled);
            SetBadge(_badgeWinget, _probe.WingetAvailable ? "Available" : "Manual Fallback", _probe.WingetAvailable);
        }

        private void UpdateModeFromPath()
        {
            _probe = SetupEngine.ProbeMachine(_pathBox.Text.Trim());
            _sideModeText.Text = _probe.ExistingInstallFound ? "Mode: Upgrade (v" + _probe.ExistingVersion + ")" : "Mode: Fresh Install";
            if (_stepIndex == 1) _nextBtn.Content = _probe.ExistingInstallFound ? "Upgrade QuizApp" : "Install QuizApp";
        }

        private static void SetBadge(Border b, string text, bool ok)
        {
            b.Background = ok ? SetupTheme.PillGreenBg : SetupTheme.PillAmberBg;
            TextBlock tb = (TextBlock)b.Child;
            tb.Text = text;
            tb.Foreground = ok ? SetupTheme.PillGreenText : SetupTheme.PillAmberText;
        }

        private async Task OnNextClickedAsync()
        {
            if (_isBusy) return;
            if (_stepIndex == 0)
            {
                ShowStep(1);
                return;
            }
            if (_stepIndex == 1)
            {
                await RunInstallationPipelineAsync();
                return;
            }
            if (_stepIndex == 3)
            {
                string launcherExe = Path.Combine(_pathBox.Text.Trim(), "QuizApp.exe");
                if (File.Exists(launcherExe))
                {
                    try { Process.Start(new ProcessStartInfo { FileName = launcherExe, WorkingDirectory = _pathBox.Text.Trim(), UseShellExecute = true }); } catch { }
                }
                Close();
            }
        }

        private async Task RunInstallationPipelineAsync()
        {
            string targetDir = _pathBox.Text.Trim();
            if (string.IsNullOrWhiteSpace(targetDir)) return;

            _isBusy = true;
            ShowStep(2);
            _nextBtn.IsEnabled = false;
            _cancelBtn.IsEnabled = false;

            try
            {
                AppendLog("Starting QuizApp " + _release.TagName + " setup -> " + targetDir);
                bool autoPrereq = _chkAutoPrereqs.IsChecked == true;
                MachineProbe probe = SetupEngine.ProbeMachine(targetDir);

                // Step 1: Auto-install missing prerequisites (Git & Node via winget; Docker via direct elevated official installer)
                bool dockerNeedsReboot = false;
                bool dockerIncomplete = false;
                if (autoPrereq)
                {
                    if (probe.WingetAvailable)
                    {
                        string winget = SetupEngine.FindWinget();
                        if (!probe.GitReady)
                        {
                            SetProgress(8, "Installing Git via winget...", true);
                            AppendLog("Installing Git.Git...");
                            int gCode = await SetupEngine.RunStreamingAsync(winget, "install --id Git.Git -e --accept-package-agreements --accept-source-agreements --silent", null, CreateWingetLogHandler("Git", 8, 10));
                            SetupEngine.RefreshProcessPath();
                            if (gCode != 0 && string.IsNullOrEmpty(SetupEngine.FindGit()))
                            {
                                AppendLog("Retrying Git installation with interactive UAC elevation...");
                                await SetupEngine.RunStreamingAsync(winget, "install --id Git.Git -e --accept-package-agreements --accept-source-agreements", null, CreateWingetLogHandler("Git", 8, 10));
                                SetupEngine.RefreshProcessPath();
                            }
                        }
                        if (!probe.NodeReady)
                        {
                            SetProgress(18, "Installing Node.js LTS via winget...", true);
                            AppendLog("Installing OpenJS.NodeJS.LTS...");
                            int nCode = await SetupEngine.RunStreamingAsync(winget, "install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements --silent", null, CreateWingetLogHandler("Node.js LTS", 18, 12));
                            SetupEngine.RefreshProcessPath();
                            if (nCode != 0 && string.IsNullOrEmpty(SetupEngine.FindNode()))
                            {
                                AppendLog("Retrying Node.js LTS installation with interactive UAC elevation...");
                                await SetupEngine.RunStreamingAsync(winget, "install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements", null, CreateWingetLogHandler("Node.js LTS", 18, 12));
                                SetupEngine.RefreshProcessPath();
                            }
                        }
                    }

                    // Docker Desktop works directly from desktop.docker.com with elevated UAC (no winget required)
                    if (!probe.DockerInstalled)
                    {
                        SetProgress(30, "Downloading official Docker Desktop Installer...", false);
                        AppendLog("Docker Desktop is missing or incomplete — running official elevated installer...");
                        int dExit = await SetupEngine.InstallDockerDesktopElevatedAsync(
                            delegate(double pVal, string msg) { SetProgress(pVal, msg, false); },
                            AppendLog);
                        SetupEngine.RefreshProcessPath();
                        if (dExit == 3010)
                        {
                            dockerNeedsReboot = true;
                            AppendLog("[NOTICE] Docker Desktop installed — restart Windows after setup finishes.");
                        }
                        else if (dExit == 0 && SetupEngine.IsDockerDesktopRegistered())
                        {
                            AppendLog("Docker Desktop installed and registered cleanly!");
                        }
                        else
                        {
                            dockerIncomplete = true;
                            AppendLog("[WARN] Docker Desktop setup did not finish (exit code " + dExit + ") — you can complete Docker setup in QuizApp Control Center.");
                        }
                    }
                }

                // Step 2: Clone, fast-forward upgrade, or release zip download
                SetProgress(46, "Fetching QuizApp " + _release.TagName + " from GitHub...", true);
                Directory.CreateDirectory(targetDir);
                string gitExe = SetupEngine.FindGit();
                bool synced = false;

                if (!string.IsNullOrEmpty(gitExe) && Directory.Exists(Path.Combine(targetDir, ".git")))
                {
                    AppendLog("Existing Git checkout detected — stopping running QuizApp services...");
                    string existingNode = SetupEngine.FindNode();
                    string launcherMjs = Path.Combine(targetDir, Path.Combine("scripts", "launcher.mjs"));
                    if (!string.IsNullOrEmpty(existingNode) && File.Exists(launcherMjs))
                    {
                        await SetupEngine.RunStreamingAsync(existingNode, "\"" + launcherMjs + "\" --stop", targetDir, AppendLog);
                    }
                    AppendLog("Pulling latest QuizApp commits and release tags...");
                    await SetupEngine.RunStreamingAsync(gitExe, "fetch --tags origin", targetDir, AppendLog);
                    int pullCode = await SetupEngine.RunStreamingAsync(gitExe, "pull --ff-only origin main", targetDir, AppendLog);
                    synced = (pullCode == 0);
                }
                else if (!string.IsNullOrEmpty(gitExe) && !File.Exists(Path.Combine(targetDir, "package.json")))
                {
                    AppendLog("Cloning https://github.com/Saubantik/QuizApp.git ...");
                    int cloneCode = await SetupEngine.RunStreamingAsync(gitExe, "clone --depth 1 \"" + SetupEngine.RepoUrl + "\" \"" + targetDir + "\"", null, AppendLog);
                    synced = (cloneCode == 0);
                }

                if (!synced)
                {
                    AppendLog("Using direct GitHub Release archive fallback...");
                    synced = await SetupEngine.DownloadAndExtractZipAsync(_release.ZipballUrl, targetDir, AppendLog);
                }

                if (!synced)
                {
                    throw new InvalidOperationException("Failed to download QuizApp source files from GitHub.");
                }

                // Step 3: Download latest QuizApp.exe binary if available on Release
                if (!string.IsNullOrEmpty(_release.LauncherExeUrl))
                {
                    SetProgress(58, "Downloading latest QuizApp.exe desktop binary...", false);
                    try
                    {
                        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
                        using (HttpClient dl = new HttpClient { Timeout = TimeSpan.FromMinutes(2) })
                        {
                            dl.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "QuizApp-Setup/" + SetupEngine.InstallerVersion);
                            byte[] exeBytes = await dl.GetByteArrayAsync(_release.LauncherExeUrl);
                            if (exeBytes != null && exeBytes.Length > 10000)
                            {
                                File.WriteAllBytes(Path.Combine(targetDir, "QuizApp.exe"), exeBytes);
                                AppendLog("Updated QuizApp.exe desktop control center binary.");
                            }
                        }
                    }
                    catch { AppendLog("Using bundled QuizApp.exe from repository."); }
                }

                // Step 4: Configure .env, install npm dependencies, generate Prisma, build app
                SetProgress(66, "Configuring environment and installing packages...", true);
                SetupEngine.EnsureSecureEnv(targetDir, AppendLog);

                string npmCmd = SetupEngine.FindNpm();
                if (!string.IsNullOrEmpty(npmCmd))
                {
                    string npxCmd = Path.Combine(Path.GetDirectoryName(npmCmd), "npx.cmd");
                    if (!File.Exists(npxCmd)) npxCmd = "npx";

                    AppendLog("Installing npm dependencies (npm install)...");
                    int npmCode = await SetupEngine.RunStreamingAsync("cmd.exe", "/c \"\"" + npmCmd + "\" install\"", targetDir, AppendLog);
                    if (npmCode != 0) AppendLog("[WARN] npm install exited with code " + npmCode + " — QuizApp Control Center can retry automatically.");

                    SetProgress(80, "Generating Prisma ORM client & building Next.js production bundle...", true);
                    AppendLog("Running prisma generate & next build...");
                    await SetupEngine.RunStreamingAsync("cmd.exe", "/c \"\"" + npxCmd + "\" prisma generate\"", targetDir, AppendLog);
                    await SetupEngine.RunStreamingAsync("cmd.exe", "/c \"\"" + npmCmd + "\" run build\"", targetDir, AppendLog);
                }
                else
                {
                    AppendLog("[NOTICE] Node.js PATH requires a fresh shell — QuizApp Control Center will complete npm build on first launch.");
                }

                File.WriteAllText(Path.Combine(targetDir, ".quizapp-version"), _release.Version + Environment.NewLine, Encoding.UTF8);

                // Step 5: Copy self as uninstaller + create shortcuts & registry entry
                SetProgress(92, "Creating shortcuts and registering application...", false);
                string selfExe = Process.GetCurrentProcess().MainModule.FileName;
                string uninstCopy = Path.Combine(targetDir, "QuizApp-Setup.exe");
                try
                {
                    if (!string.Equals(Path.GetFullPath(selfExe), Path.GetFullPath(uninstCopy), StringComparison.OrdinalIgnoreCase))
                    {
                        File.Copy(selfExe, uninstCopy, true);
                    }
                }
                catch { }

                string appExe = Path.Combine(targetDir, "QuizApp.exe");
                string icoPath = Path.Combine(targetDir, Path.Combine("scripts", "quizapp.ico"));

                if (_chkDesktop.IsChecked == true)
                {
                    string desktopLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "QuizApp.lnk");
                    SetupEngine.CreateShortcut(desktopLnk, appExe, "", targetDir, icoPath, "QuizApp — Learn. Challenge. Improve.");
                    AppendLog("Created Desktop shortcut: QuizApp.lnk");
                }

                if (_chkStartMenu.IsChecked == true)
                {
                    string smFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "QuizApp");
                    SetupEngine.CreateShortcut(Path.Combine(smFolder, "QuizApp.lnk"), appExe, "", targetDir, icoPath, "Launch QuizApp Desktop Control Center");
                    SetupEngine.CreateShortcut(Path.Combine(smFolder, "Uninstall QuizApp.lnk"), uninstCopy, "--uninstall --install-dir \"" + targetDir + "\"", targetDir, icoPath, "Uninstall QuizApp");
                    AppendLog("Created Start Menu shortcuts in Programs\\QuizApp.");
                }

                if (_chkRegisterApp.IsChecked == true)
                {
                    SetupEngine.RegisterUninstallEntry(targetDir, _release.Version, uninstCopy);
                    AppendLog("Registered QuizApp " + _release.TagName + " in Windows Installed Apps.");
                }

                SetProgress(100, "Installation completed cleanly!", false);
                string extraNotice = "";
                if (dockerNeedsReboot)
                {
                    extraNotice = "\n• IMPORTANT: Restart Windows once so Docker Desktop / WSL2 finishes initializing before launching QuizApp.";
                }
                else if (dockerIncomplete)
                {
                    extraNotice = "\n• NOTE: Docker Desktop still needs Administrator approval to finish setup — open QuizApp Control Center and click 'Install Missing' (or install from docker.com).";
                }
                _doneSummary.Text =
                    "QuizApp " + _release.TagName + " has been installed to:\n" + targetDir + "\n\n" +
                    "• Desktop Control Center (QuizApp.exe) includes automatic GitHub Release update checking.\n" +
                    "• Click 'Launch QuizApp Now' to start PostgreSQL, seed the 1,023-question bank, and open your browser." + extraNotice;

                _isBusy = false;
                _nextBtn.IsEnabled = true;
                ShowStep(3);
            }
            catch (Exception ex)
            {
                AppendLog("[FAILED] " + ex.Message);
                SetProgress(0, "Installation failed — review the log above.", false);
                _isBusy = false;
                _cancelBtn.IsEnabled = true;
                _cancelBtn.Content = "Close";
            }
        }
    }

    public static class Program
    {
        [STAThread]
        public static int Main(string[] args)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;

            string customInstallDir = null;
            string previewPath = null;
            bool doUninstall = false;
            bool doCheck = false;
            bool showVer = false;

            if (args != null)
            {
                for (int i = 0; i < args.Length; i++)
                {
                    string a = args[i];
                    if (a == "--version") showVer = true;
                    else if (a == "--check") doCheck = true;
                    else if (a == "--uninstall") doUninstall = true;
                    else if (a == "--install-dir" && i + 1 < args.Length) customInstallDir = args[++i];
                    else if (a == "--render-preview" && i + 1 < args.Length) previewPath = args[++i];
                }
            }

            if (showVer || doCheck)
            {
                if (!Console.IsOutputRedirected) NativeWin.AttachConsole(NativeWin.ATTACH_PARENT_PROCESS);
                if (showVer)
                {
                    Console.WriteLine("QuizApp Setup v" + SetupEngine.InstallerVersion);
                    return 0;
                }
                string checkDir = string.IsNullOrWhiteSpace(customInstallDir) ? SetupEngine.DefaultInstallDir : customInstallDir;
                MachineProbe pr = SetupEngine.ProbeMachine(checkDir);
                ReleaseMetadata rm = SetupEngine.FetchLatestReleaseAsync().GetAwaiter().GetResult();
                Console.WriteLine("QUIZAPP_SETUP_VERSION=" + SetupEngine.InstallerVersion);
                Console.WriteLine("LATEST_RELEASE=" + rm.TagName + " (GitHub=" + rm.FetchedFromGitHub + ")");
                Console.WriteLine("GIT=" + (pr.GitReady ? pr.GitVersion : "MISSING"));
                Console.WriteLine("NODE=" + (pr.NodeReady ? pr.NodeVersion : "MISSING"));
                Console.WriteLine("DOCKER=" + (pr.DockerInstalled ? "INSTALLED" : "MISSING"));
                Console.WriteLine("WINGET=" + (pr.WingetAvailable ? "AVAILABLE" : "MISSING"));
                return 0;
            }

            if (doUninstall)
            {
                return RunUninstallFlow(string.IsNullOrWhiteSpace(customInstallDir) ? SetupEngine.DefaultInstallDir : customInstallDir);
            }

            Application app = new Application();
            app.ShutdownMode = ShutdownMode.OnMainWindowClose;
            SetupWizardWindow win = new SetupWizardWindow(customInstallDir);

            if (!string.IsNullOrWhiteSpace(previewPath))
            {
                win.WindowStartupLocation = WindowStartupLocation.Manual;
                win.Left = -2400;
                win.Top = -2400;
                win.ShowInTaskbar = false;
                win.Loaded += async delegate
                {
                    await Task.Delay(1400);
                    try
                    {
                        FrameworkElement contentEl = (FrameworkElement)win.Content;
                        RenderTargetBitmap rtb = new RenderTargetBitmap(
                            (int)Math.Ceiling(contentEl.ActualWidth * 2),
                            (int)Math.Ceiling(contentEl.ActualHeight * 2),
                            192,
                            192,
                            PixelFormats.Pbgra32);
                        rtb.Render(contentEl);
                        PngBitmapEncoder enc = new PngBitmapEncoder();
                        enc.Frames.Add(BitmapFrame.Create(rtb));
                        string dir = Path.GetDirectoryName(Path.GetFullPath(previewPath));
                        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                        using (FileStream fs = File.Create(previewPath)) enc.Save(fs);
                    }
                    finally
                    {
                        win.Close();
                    }
                };
            }

            app.Run(win);
            return 0;
        }

        private static int RunUninstallFlow(string targetDir)
        {
            MessageBoxResult res = MessageBox.Show(
                "Uninstall QuizApp from:\n" + targetDir + "\n\nNote: Your PostgreSQL Docker volume is preserved safely unless removed manually via Docker.",
                "Uninstall QuizApp",
                MessageBoxButton.YesNo,
                MessageBoxImage.Question);
            if (res != MessageBoxResult.Yes) return 0;

            try
            {
                string nodeExe = SetupEngine.FindNode();
                string mjs = Path.Combine(targetDir, Path.Combine("scripts", "launcher.mjs"));
                if (!string.IsNullOrEmpty(nodeExe) && File.Exists(mjs))
                {
                    int c;
                    SetupEngine.RunCapture(nodeExe, "\"" + mjs + "\" --stop", targetDir, 15000, out c);
                }
                string deskLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "QuizApp.lnk");
                if (File.Exists(deskLnk)) File.Delete(deskLnk);
                string smDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "QuizApp");
                if (Directory.Exists(smDir)) Directory.Delete(smDir, true);
                SetupEngine.RemoveUninstallEntry();

                // Schedule folder cleanup after uninstaller exits
                string bat = Path.Combine(Path.GetTempPath(), "quizapp-cleanup.cmd");
                File.WriteAllText(
                    bat,
                    "@echo off\r\ntimeout /t 2 /nobreak >nul\r\nrmdir /s /q \"" + targetDir + "\" >nul 2>&1\r\ndel \"%~f0\"\r\n",
                    Encoding.ASCII);
                Process.Start(new ProcessStartInfo { FileName = "cmd.exe", Arguments = "/c \"" + bat + "\"", UseShellExecute = false, CreateNoWindow = true });

                MessageBox.Show("QuizApp has been uninstalled cleanly.", "QuizApp Uninstalled", MessageBoxButton.OK, MessageBoxImage.Information);
                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show("Uninstall encountered an error: " + ex.Message, "QuizApp Uninstall", MessageBoxButton.OK, MessageBoxImage.Error);
                return 1;
            }
        }
    }
}
