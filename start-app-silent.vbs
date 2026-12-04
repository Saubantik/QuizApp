Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
ScriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = ScriptDir

' Delegate silently to the unified QuizApp.exe launcher (--start)
Dim rc
rc = WshShell.Run("cmd /c QuizApp.exe --start", 0, True)
If rc <> 0 Then
  MsgBox "QuizApp failed to start (exit code " & rc & "). Check logs\launcher.log for details.", vbExclamation, "QuizApp Launcher"
End If
