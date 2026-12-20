@echo off
setlocal

"%~dp0/byazen" --register
if %errorlevel% neq 0 (
    echo Registration failed. Make sure byazen is in the same folder as this script.
    pause
    exit /b %errorlevel%
)

pause
endlocal
