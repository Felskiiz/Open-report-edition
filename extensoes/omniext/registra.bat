@echo off
rem Rode como administrador. Registra para 32 e 64 bits, o Omni usa o que for dele.
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework\v4.0.30319\RegAsm.exe" /nologo /codebase OmniExt.dll
if exist "%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\RegAsm.exe" "%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\RegAsm.exe" /nologo /codebase OmniExt.dll
pause
