@echo off
setlocal

"%~dp0/byazen" --unregister
if %errorlevel% neq 0 (
    echo Deregistration failed. Make sure byazen is in the same folder as this script.
    pause
    exit /b %errorlevel%
)

pause
endlocal
