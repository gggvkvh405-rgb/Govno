!include "LogicLib.nsh"
!macro StopInstalledPlayer
  DetailPrint "Проверяем, запущен ли ByAzen…"
  StrCpy $6 0
  next_scan:
    StrCpy $0 0
  next_window:
    FindWindow $0 "Tauri Window" "" 0 $0
    StrCmp $0 0 check_file
    System::Call 'user32::GetWindowThreadProcessId(p r0, *i .r1)'
    System::Call 'kernel32::OpenProcess(i 0x101000, i 0, i r1) p.r2'
    StrCmp $2 0 next_window
    StrCpy $3 ""
    System::Call 'kernel32::QueryFullProcessImageNameW(p r2, i 0, w .r3, *i ${NSIS_MAX_STRLEN}) i.r4'
    StrCmp $4 0 skip_window
    StrCmp $3 "$INSTDIR\ByAzen.exe" 0 skip_window
    DetailPrint "Закрываем ByAzen и ждём завершения…"
    System::Call 'user32::PostMessageW(p r0, i 0x10, p 0, p 0)'
    System::Call 'kernel32::WaitForSingleObject(p r2, i 12000) i.r4'
    System::Call 'kernel32::CloseHandle(p r2)'
    StrCmp $4 0 next_scan busy
  skip_window:
    System::Call 'kernel32::CloseHandle(p r2)'
    Goto next_window
  check_file:
    IfFileExists "$INSTDIR\ByAzen.exe" 0 ready
    System::Call 'kernel32::CreateFileW(w "$INSTDIR\ByAzen.exe", i 0x40000000, i 7, p 0, i 3, i 0, p 0) p.r5'
    StrCmp $5 -1 locked
    System::Call 'kernel32::CloseHandle(p r5)'
    Goto ready
  locked:
    IntOp $6 $6 + 1
    IntCmp $6 30 busy 0 busy
    Sleep 200
    Goto next_scan
  busy:
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Не удалось закрыть ByAzen. Закройте приложение и нажмите «Повторить»." /SD IDCANCEL IDRETRY retry
    SetErrorLevel 1
    Abort
  retry:
    StrCpy $6 0
    Goto next_scan
  ready:
!macroend