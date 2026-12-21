#include <windows.h>

/* __BOOT_B64__ is replaced at build time with the base64 (UTF-16LE) of bootstrap.ps1 */
static const wchar_t kParams[] =
    L"-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand __BOOT_B64__";

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPSTR lpCmdLine, int nCmdShow) {
    wchar_t self[MAX_PATH];
    DWORD n = GetModuleFileNameW(NULL, self, MAX_PATH);
    if (n == 0 || n >= MAX_PATH) {
        return 1;
    }
    if (!SetEnvironmentVariableW(L"BYAZEN_EXE", self)) {
        return 1;
    }
    HINSTANCE r = ShellExecuteW(NULL, L"open", L"powershell.exe", kParams, NULL, SW_SHOWNORMAL);
    if ((INT_PTR)r <= 32) {
        return 1;
    }
    return 0;
}
