using System;
using System.Diagnostics;
using System.IO;

class QuizAppLauncher
{
    static int Main(string[] args)
    {
        try
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string scriptPath = Path.Combine(exeDir, Path.Combine("scripts", "launcher.mjs"));

            if (!File.Exists(scriptPath))
            {
                Console.Error.WriteLine("Error: scripts\\launcher.mjs not found next to QuizApp.exe.");
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey();
                return 1;
            }

            string extraArgs = args.Length > 0 ? " " + string.Join(" ", args) : "";
            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = "node";
            psi.Arguments = "\"" + scriptPath + "\"" + extraArgs;
            psi.WorkingDirectory = exeDir;
            psi.UseShellExecute = false;

            Process proc = Process.Start(psi);
            if (proc == null)
            {
                Console.Error.WriteLine("Failed to launch Node.js. Ensure Node.js v20+ is installed.");
                return 1;
            }
            proc.WaitForExit();
            if (proc.ExitCode != 0)
            {
                Console.WriteLine("\nQuizApp launcher exited with code " + proc.ExitCode + ". Press any key to close...");
                Console.ReadKey();
            }
            return proc.ExitCode;
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("QuizApp Launcher Error: " + ex.Message);
            Console.WriteLine("Press any key to exit...");
            Console.ReadKey();
            return 1;
        }
    }
}
