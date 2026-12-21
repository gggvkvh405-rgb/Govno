// ByAzen launcher: распаковывает PE-ресурс (payload), качает Electron штатным
// WinAPI (URLDownloadToFile), затем запускает bootstrap.ps1 через -File.
// Никакой обфускации: никаких -EncodedCommand, никаких данных, приклеенных к PE.
#define UNICODE
#define _UNICODE
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#ifndef _WIN32_IE
#define _WIN32_IE 0x0500
#endif
#include <windows.h>
#include <commctrl.h>
#include <urlmon.h>
#include <strsafe.h>

#define ID_APPZIP    101
#define ID_BOOTSTRAP 102
#define WM_APP_DONE  (WM_APP + 1)

static HINSTANCE g_inst;
static HWND g_hwnd = NULL;
static HWND g_bar = NULL;
static int g_pos = 0;
static volatile LONG g_dl_ok = 0;
static wchar_t g_electron_url[] = L"__ELECTRON_URL__";
static wchar_t g_dl_dst[MAX_PATH];

static void fail(const wchar_t *msg)
{
    MessageBoxW(NULL, msg, L"ByAzen — ошибка", MB_ICONERROR | MB_OK);
    ExitProcess(1);
}

static int write_resource(int id, const wchar_t *out)
{
    HRSRC res = FindResourceW(NULL, MAKEINTRESOURCEW(id), RT_RCDATA);
    if (!res)
        return 0;
    HGLOBAL h = LoadResource(NULL, res);
    DWORD sz = SizeofResource(NULL, res);
    const char *data = (const char *)LockResource(h);
    if (!data || !sz)
        return 0;
    HANDLE f = CreateFileW(out, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                           FILE_ATTRIBUTE_NORMAL, NULL);
    if (f == INVALID_HANDLE_VALUE)
        return 0;
    DWORD written = 0;
    BOOL ok = WriteFile(f, data, sz, &written, NULL) && written == sz;
    CloseHandle(f);
    return ok ? 1 : 0;
}

static DWORD WINAPI download_thread(LPVOID param)
{
    (void)param;
    CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);
    HRESULT hr = URLDownloadToFileW(NULL, g_electron_url, g_dl_dst, 0, NULL);
    g_dl_ok = SUCCEEDED(hr) ? 1 : 0;
    CoUninitialize();
    if (g_hwnd)
        PostMessageW(g_hwnd, WM_APP_DONE, 0, 0);
    return 0;
}

static LRESULT CALLBACK wnd_proc(HWND h, UINT msg, WPARAM w, LPARAM l)
{
    switch (msg) {
    case WM_TIMER:
        g_pos = (g_pos + 6) % 101;
        if (g_bar)
            SendMessageW(g_bar, PBM_SETPOS, (WPARAM)g_pos, 0);
        return 0;
    case WM_APP_DONE:
        PostQuitMessage(0);
        return 0;
    case WM_CLOSE: /* окно нельзя закрыть, пока идёт установка */
        return 0;
    default:
        return DefWindowProcW(h, msg, w, l);
    }
}

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE prev, LPWSTR cmd, int show)
{
    (void)prev;
    (void)cmd;
    (void)show;
    g_inst = inst;

    wchar_t tmp[MAX_PATH];
    if (!GetTempPathW(MAX_PATH, tmp))
        fail(L"Не удалось получить путь TEMP.");
    if (FAILED(StringCchCatW(tmp, MAX_PATH, L"ByAzen-Setup\\")))
        fail(L"Путь слишком длинный.");
    CreateDirectoryW(tmp, NULL);

    wchar_t appzip[MAX_PATH], boot[MAX_PATH], elzip[MAX_PATH], ps[MAX_PATH];
    wchar_t sys[MAX_PATH], cmdline[2048];
    StringCchPrintfW(appzip, MAX_PATH, L"%sapp.zip", tmp);
    StringCchPrintfW(boot, MAX_PATH, L"%sbootstrap.ps1", tmp);
    StringCchPrintfW(elzip, MAX_PATH, L"%selectron.zip", tmp);

    if (!write_resource(ID_APPZIP, appzip))
        fail(L"Повреждённый установщик: не найден payload (app.zip).");
    if (!write_resource(ID_BOOTSTRAP, boot))
        fail(L"Повреждённый установщик: не найден скрипт (bootstrap.ps1).");

    if (!GetSystemDirectoryW(sys, MAX_PATH))
        fail(L"Не удалось найти системный каталог.");
    StringCchPrintfW(ps, MAX_PATH, L"%s\\WindowsPowerShell\\v1.0\\powershell.exe", sys);

    INITCOMMONCONTROLSEX icc;
    icc.dwSize = sizeof(icc);
    icc.dwICC = ICC_PROGRESS_CLASS;
    InitCommonControlsEx(&icc);

    WNDCLASSW wc;
    ZeroMemory(&wc, sizeof(wc));
    wc.lpfnWndProc = wnd_proc;
    wc.hInstance = g_inst;
    wc.lpszClassName = L"ByAzenSetupWnd";
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    RegisterClassW(&wc);

    g_hwnd = CreateWindowExW(0, L"ByAzenSetupWnd", L"ByAzen — установка",
                             WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU,
                             CW_USEDEFAULT, CW_USEDEFAULT, 440, 150,
                             NULL, NULL, g_inst, NULL);
    if (!g_hwnd)
        fail(L"Не удалось создать окно установки.");

    CreateWindowExW(0, L"STATIC",
                    L"Подготовка: скачивание компонентов Electron (около 200 МБ)…",
                    WS_CHILD | WS_VISIBLE | SS_LEFT,
                    16, 16, 400, 44, g_hwnd, NULL, g_inst, NULL);

    g_bar = CreateWindowExW(0, PROGRESS_CLASSW, NULL,
                            WS_CHILD | WS_VISIBLE,
                            16, 72, 400, 18, g_hwnd, NULL, g_inst, NULL);
    SendMessageW(g_bar, PBM_SETRANGE, 0, MAKELPARAM(0, 100));

    ShowWindow(g_hwnd, SW_SHOW);
    UpdateWindow(g_hwnd);
    SetTimer(g_hwnd, 1, 40, NULL);

    lstrcpynW(g_dl_dst, elzip, MAX_PATH);
    HANDLE th = CreateThread(NULL, 0, download_thread, NULL, 0, NULL);
    if (!th)
        fail(L"Не удалось запустить поток загрузки.");
    CloseHandle(th);

    MSG m;
    while (GetMessageW(&m, NULL, 0, 0) > 0) {
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }

    if (!g_dl_ok) {
        DeleteFileW(elzip);
        fail(L"Не удалось скачать Electron.\nПроверьте подключение к интернету и повторите установку.");
    }

    StringCchPrintfW(cmdline, 2048,
                     L"\"%s\" -NoProfile -ExecutionPolicy Bypass -File \"%s\" \"%s\" \"%s\"",
                     ps, boot, appzip, elzip);

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);
    if (!CreateProcessW(NULL, cmdline, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi))
        fail(L"Не удалось запустить установщик.");
    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD code = 1;
    GetExitCodeProcess(pi.hProcess, &code);
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);

    if (code == 0) {
        DeleteFileW(appzip);
        DeleteFileW(boot);
        DeleteFileW(elzip);
        RemoveDirectoryW(tmp);
    }
    return (int)code;
}
