Unicode true
!include "MUI2.nsh"
!include "close.nsh"
Name "ByAzen 3.0.0"
OutFile "ByAzen-Setup-3.0.0.exe"
InstallDir "$LOCALAPPDATA\Programs\ByAzen-Rust"
RequestExecutionLevel user
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\ByAzen.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
Section
 !insertmacro StopInstalledPlayer
 SetOutPath "$INSTDIR"
 File "portable\ByAzen.exe"
 File "portable\WebView2Loader.dll"
 File "LICENSE"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\ByAzen Rust.lnk" "$INSTDIR\ByAzen.exe"
 CreateShortcut "$DESKTOP\ByAzen Rust.lnk" "$INSTDIR\ByAzen.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ByAzenRust" "DisplayName" "ByAzen Rust"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ByAzenRust" "DisplayVersion" "3.0.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ByAzenRust" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ByAzenRust" "DisplayIcon" "$INSTDIR\ByAzen.exe"
SectionEnd
Section "Uninstall"
 !insertmacro StopInstalledPlayer
 Delete "$INSTDIR\ByAzen.exe"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\LICENSE"
 Delete "$INSTDIR\Uninstall.exe"
 Delete "$SMPROGRAMS\ByAzen Rust.lnk"
 Delete "$DESKTOP\ByAzen Rust.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ByAzenRust"
 RMDir "$INSTDIR"
SectionEnd
