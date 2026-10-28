@echo off
rem Compila com o csc do .NET Framework 4 que vem no Windows; não precisa de Visual Studio.
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe" /nologo /target:library /platform:anycpu /out:OmniExt.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll Grafico.cs
if errorlevel 1 pause & exit /b 1
echo OmniExt.dll gerada.
pause
