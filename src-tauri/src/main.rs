#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use tauri_plugin_autostart::ManagerExt;

struct TrayAutoStartItem(Mutex<Option<CheckMenuItem<tauri::Wry>>>);

fn autostart_state_path(app: &AppHandle) -> PathBuf {
    default_data_dir(app).join(".autostart-initialized")
}

fn read_autostart_pref(app: &AppHandle) -> Option<(bool, String)> {
    let raw = fs::read_to_string(autostart_state_path(app)).ok()?;
    let mut enabled: Option<bool> = None;
    let mut exe = String::new();
    for line in raw.lines() {
        let trimmed = line.trim();
        if let Some(val) = trimmed.strip_prefix("enabled=") {
            enabled = Some(val.eq_ignore_ascii_case("true"));
        } else if let Some(val) = trimmed.strip_prefix("exe=") {
            exe = val.to_string();
        } else if trimmed == "1" && enabled.is_none() {
            // Backwards compatibility with legacy marker file
            enabled = Some(true);
        }
    }
    enabled.map(|e| (e, exe))
}

fn write_autostart_pref(app: &AppHandle, enabled: bool) {
    let data_dir = default_data_dir(app);
    let _ = fs::create_dir_all(&data_dir);
    let exe = std::env::current_exe()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_default();
    let body = format!("enabled={}\nexe={}\n", if enabled { "true" } else { "false" }, exe);
    let _ = fs::write(autostart_state_path(app), body);
}

fn sync_tray_autostart_checkbox(app: &AppHandle, checked: bool) {
    if let Some(state) = app.try_state::<TrayAutoStartItem>() {
        if let Ok(guard) = state.0.lock() {
            if let Some(item) = guard.as_ref() {
                let _ = item.set_checked(checked);
            }
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ActiveAppInfo {
    app_name: String,
    process_name: String,
    window_title: String,
    exe_path: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StorageInfo {
    data_dir: String,
    default_data_dir: String,
    is_custom: bool,
    free_bytes: Option<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SaveResult {
    ok: bool,
    canceled: bool,
    error: Option<String>,
    file_path: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct OpenResult {
    ok: bool,
    canceled: bool,
    error: Option<String>,
    file_path: Option<String>,
    content: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UninstallInfo {
    is_windows: bool,
    is_packaged: bool,
    has_uninstaller: bool,
    is_portable: bool,
    data_dir: String,
    default_data_dir: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UninstallResult {
    ok: bool,
    mode: Option<String>,
    error: Option<String>,
}

#[derive(Deserialize)]
struct DialogFilter {
    name: String,
    extensions: Vec<String>,
}

fn show_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

fn default_data_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("DeskWellRust"))
}

#[cfg(windows)]
fn encode_utf16le_base64(input: &str) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut bytes = Vec::with_capacity(input.len() * 2);
    for unit in input.encode_utf16() {
        bytes.extend_from_slice(&unit.to_le_bytes());
    }
    let mut out = String::with_capacity((bytes.len() + 2) / 3 * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((triple >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3f) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((triple >> 6) & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(triple & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

#[cfg(windows)]
fn parse_uninstall_string(raw: &str) -> Option<PathBuf> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    let path_str = if let Some(rest) = trimmed.strip_prefix('"') {
        rest.split('"').next()?
    } else if let Some(idx) = trimmed.to_ascii_lowercase().find(".exe") {
        &trimmed[..idx + 4]
    } else {
        trimmed.split_whitespace().next()?
    };
    let candidate = PathBuf::from(path_str.trim());
    if candidate.exists() {
        Some(candidate)
    } else {
        None
    }
}

#[cfg(windows)]
fn query_uninstall_registry() -> Option<PathBuf> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let keys = [
        r"HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\DeskWell (Rust)",
        r"HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DeskWell (Rust)",
        r"HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\com.deskwell.rust",
    ];
    for key in keys {
        let output = std::process::Command::new("reg.exe")
            .args(["query", key, "/v", "UninstallString"])
            .creation_flags(CREATE_NO_WINDOW)
            .output();
        if let Ok(out) = output {
            if out.status.success() {
                let text = String::from_utf8_lossy(&out.stdout);
                for line in text.lines() {
                    if line.contains("UninstallString") {
                        if let Some(pos) = line.find("REG_") {
                            let after_type = &line[pos..];
                            if let Some(ws) = after_type.find(char::is_whitespace) {
                                let value = after_type[ws..].trim();
                                if let Some(p) = parse_uninstall_string(value) {
                                    return Some(p);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    None
}

fn find_windows_uninstaller() -> Option<PathBuf> {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            for name in ["uninstall.exe", "Uninstall DeskWell (Rust).exe", "Uninstall DeskWell.exe"] {
                let candidate = dir.join(name);
                if candidate.exists() {
                    return Some(candidate);
                }
            }
            if let Ok(entries) = fs::read_dir(dir) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if let Some(fname) = path.file_name().and_then(|n| n.to_str()) {
                        let lower = fname.to_ascii_lowercase();
                        if lower.starts_with("uninstall") && lower.ends_with(".exe") && path.exists() {
                            return Some(path);
                        }
                    }
                }
            }
        }
    }
    #[cfg(windows)]
    {
        if let Some(reg_path) = query_uninstall_registry() {
            return Some(reg_path);
        }
    }
    None
}

#[cfg(windows)]
mod win_native {
    use super::ActiveAppInfo;
    use std::path::Path;
    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::SystemInformation::{GetTickCount, GetTickCount64};
    use windows_sys::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetForegroundWindow, GetWindowTextW, GetWindowThreadProcessId,
    };

    pub fn idle_seconds() -> u64 {
        unsafe {
            let mut info = LASTINPUTINFO {
                cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32,
                dwTime: 0,
            };
            if GetLastInputInfo(&mut info) == 0 {
                return 0;
            }
            let now = GetTickCount();
            let elapsed_ms = now.wrapping_sub(info.dwTime);
            (elapsed_ms / 1000) as u64
        }
    }

    pub fn uptime_seconds() -> u64 {
        unsafe { GetTickCount64() / 1000 }
    }

    pub fn active_app() -> Option<ActiveAppInfo> {
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.is_null() {
                return None;
            }

            let mut title_buf = [0u16; 512];
            let title_len = GetWindowTextW(hwnd, title_buf.as_mut_ptr(), title_buf.len() as i32);
            let window_title = if title_len > 0 {
                String::from_utf16_lossy(&title_buf[..title_len as usize])
                    .trim()
                    .to_string()
            } else {
                String::new()
            };

            let mut pid: u32 = 0;
            GetWindowThreadProcessId(hwnd, &mut pid);
            if pid == 0 {
                return None;
            }

            let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if handle.is_null() {
                return None;
            }

            let mut path_buf = [0u16; 1024];
            let mut size = path_buf.len() as u32;
            let ok = QueryFullProcessImageNameW(handle, 0, path_buf.as_mut_ptr(), &mut size);
            CloseHandle(handle);

            if ok == 0 || size == 0 {
                return None;
            }

            let exe_path = String::from_utf16_lossy(&path_buf[..size as usize]);
            let stem = Path::new(&exe_path)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .trim()
                .to_string();

            if stem.is_empty() {
                return None;
            }

            // Skip transient Windows shell overlays so App Usage stays clean
            let lower_stem = stem.to_ascii_lowercase();
            if matches!(
                lower_stem.as_str(),
                "lockapp"
                    | "logonui"
                    | "searchhost"
                    | "searchapp"
                    | "startmenuexperiencehost"
                    | "shellexperiencehost"
                    | "textinputhost"
                    | "screenclippinghost"
            ) {
                return None;
            }

            // Microsoft Store / UWP apps (WhatsApp, Calculator, Photos, Store, etc.)
            // report ApplicationFrameHost.exe as the outer frame process.
            let is_uwp_frame = stem.eq_ignore_ascii_case("ApplicationFrameHost");
            if is_uwp_frame && window_title.is_empty() {
                return None;
            }
            let resolved_name = if is_uwp_frame {
                window_title.clone()
            } else {
                stem
            };

            Some(ActiveAppInfo {
                app_name: resolved_name.clone(),
                process_name: resolved_name,
                window_title,
                exe_path: if is_uwp_frame { None } else { Some(exe_path) },
            })
        }
    }

    pub fn extract_exe_icon(exe_path: &str) -> Option<String> {
        use std::collections::HashMap;
        use std::os::windows::process::CommandExt;
        use std::sync::{Mutex, OnceLock};

        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        static ICON_CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();

        let trimmed = exe_path.trim();
        if trimmed.is_empty() {
            return None;
        }
        let path = Path::new(trimmed);
        if !path.is_file() {
            return None;
        }
        if !path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("exe"))
            .unwrap_or(false)
        {
            return None;
        }

        let key = trimmed.to_ascii_lowercase();
        let cache = ICON_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
        if let Ok(guard) = cache.lock() {
            if let Some(cached) = guard.get(&key) {
                return cached.clone();
            }
        }

        let safe_path = trimmed.replace('\'', "''");
        let ps_script = format!(
            "$ErrorActionPreference='Stop'; \
             Add-Type -AssemblyName System.Drawing; \
             $p='{p}'; \
             if (-not [System.IO.File]::Exists($p)) {{ exit 0 }}; \
             $ico=[System.Drawing.Icon]::ExtractAssociatedIcon($p); \
             if ($null -eq $ico) {{ exit 0 }}; \
             try {{ \
               $bmp=$ico.ToBitmap(); \
               try {{ \
                 $ms=New-Object System.IO.MemoryStream; \
                 try {{ \
                   $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); \
                   [Console]::Out.Write('data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray())); \
                 }} finally {{ $ms.Dispose() }} \
               }} finally {{ $bmp.Dispose() }} \
             }} finally {{ $ico.Dispose() }}",
            p = safe_path
        );

        let result = std::process::Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-WindowStyle",
                "Hidden",
                "-Command",
                &ps_script,
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .ok()
            .and_then(|out| {
                if !out.status.success() {
                    return None;
                }
                let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if s.starts_with("data:image/png;base64,") && s.len() > 64 {
                    Some(s)
                } else {
                    None
                }
            });

        if let Ok(mut guard) = cache.lock() {
            if guard.len() >= 256 {
                guard.clear();
            }
            guard.insert(key, result.clone());
        }
        result
    }

    pub fn show_toast_notification(title: &str, body: &str) {
        use std::os::windows::process::CommandExt;

        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let t = title.trim().to_string();
        let b = body.trim().to_string();
        if t.is_empty() && b.is_empty() {
            return;
        }

        // Pass title & body via env vars so Bengali/Unicode/emoji/quotes never break PowerShell parsing
        let ps_script = "\
            $ErrorActionPreference='SilentlyContinue'; \
            $t=[Environment]::GetEnvironmentVariable('DESKWELL_TOAST_TITLE'); \
            $b=[Environment]::GetEnvironmentVariable('DESKWELL_TOAST_BODY'); \
            $shown=$false; \
            try { \
              [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null; \
              [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null; \
              $et=[System.Security.SecurityElement]::Escape($t); \
              $eb=[System.Security.SecurityElement]::Escape($b); \
              $xml=New-Object Windows.Data.Xml.Dom.XmlDocument; \
              $xml.LoadXml(\"<toast><visual><binding template='ToastText02'><text id='1'>$et</text><text id='2'>$eb</text></binding></visual></toast>\"); \
              $toast=[Windows.UI.Notifications.ToastNotification]::new($xml); \
              [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('com.deskwell.rust').Show($toast); \
              $shown=$true; \
            } catch {} \
            if (-not $shown) { \
              try { \
                Add-Type -AssemblyName System.Windows.Forms; \
                Add-Type -AssemblyName System.Drawing; \
                $n=New-Object System.Windows.Forms.NotifyIcon; \
                $n.Icon=[System.Drawing.SystemIcons]::Information; \
                $n.BalloonTipTitle=$t; \
                $n.BalloonTipText=$b; \
                $n.Visible=$true; \
                $n.ShowBalloonTip(6000); \
                Start-Sleep -Milliseconds 6500; \
                $n.Dispose(); \
              } catch {} \
            }";

        std::thread::spawn(move || {
            let _ = std::process::Command::new("powershell.exe")
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-WindowStyle",
                    "Hidden",
                    "-Command",
                    ps_script,
                ])
                .env("DESKWELL_TOAST_TITLE", t)
                .env("DESKWELL_TOAST_BODY", b)
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        });
    }
}

#[cfg(not(windows))]
mod win_native {
    use super::ActiveAppInfo;
    pub fn idle_seconds() -> u64 {
        0
    }
    pub fn uptime_seconds() -> u64 {
        0
    }
    pub fn active_app() -> Option<ActiveAppInfo> {
        None
    }
    pub fn extract_exe_icon(_exe_path: &str) -> Option<String> {
        None
    }
    pub fn show_toast_notification(_title: &str, _body: &str) {}
}

#[tauri::command]
fn get_idle_time() -> u64 {
    win_native::idle_seconds()
}

#[tauri::command]
fn get_uptime() -> u64 {
    win_native::uptime_seconds()
}

#[tauri::command]
fn get_active_app() -> Option<ActiveAppInfo> {
    win_native::active_app()
}

#[tauri::command]
async fn get_exe_icon(exe_path: String) -> Option<String> {
    tauri::async_runtime::spawn_blocking(move || win_native::extract_exe_icon(&exe_path))
        .await
        .ok()
        .flatten()
}

#[tauri::command]
fn get_autostart(app: AppHandle) -> bool {
    app.autolaunch().is_enabled().unwrap_or(false)
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> bool {
    let mgr = app.autolaunch();
    let _ = if enabled {
        mgr.enable()
    } else {
        mgr.disable()
    };
    let actual = mgr.is_enabled().unwrap_or(false);
    write_autostart_pref(&app, actual);
    sync_tray_autostart_checkbox(&app, actual);
    actual
}

#[tauri::command]
fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
fn get_storage_info(app: AppHandle) -> StorageInfo {
    let dir = default_data_dir(&app);
    let _ = fs::create_dir_all(&dir);
    let path_str = dir.to_string_lossy().to_string();
    StorageInfo {
        data_dir: path_str.clone(),
        default_data_dir: path_str,
        is_custom: false,
        free_bytes: None,
    }
}

#[tauri::command]
fn open_storage_folder(app: AppHandle) -> bool {
    let dir = default_data_dir(&app);
    let _ = fs::create_dir_all(&dir);
    open::that(dir).is_ok()
}

#[tauri::command]
fn relaunch_app(app: AppHandle) {
    app.restart();
}

#[tauri::command]
fn save_text_file(
    content: String,
    default_file_name: String,
    filters: Option<Vec<DialogFilter>>,
) -> SaveResult {
    let mut dialog = rfd::FileDialog::new().set_file_name(&default_file_name);
    if let Some(list) = filters {
        for f in list {
            let ext_refs: Vec<&str> = f.extensions.iter().map(|s| s.as_str()).collect();
            if !ext_refs.is_empty() {
                dialog = dialog.add_filter(&f.name, &ext_refs);
            }
        }
    } else {
        dialog = dialog.add_filter("JSON Backup", &["json"]);
    }

    match dialog.save_file() {
        None => SaveResult {
            ok: false,
            canceled: true,
            error: None,
            file_path: None,
        },
        Some(path) => match fs::write(&path, content.as_bytes()) {
            Ok(_) => SaveResult {
                ok: true,
                canceled: false,
                error: None,
                file_path: Some(path.to_string_lossy().to_string()),
            },
            Err(e) => SaveResult {
                ok: false,
                canceled: false,
                error: Some(e.to_string()),
                file_path: None,
            },
        },
    }
}

#[tauri::command]
fn open_backup_file() -> OpenResult {
    match rfd::FileDialog::new()
        .add_filter("DeskWell Backup", &["json"])
        .pick_file()
    {
        None => OpenResult {
            ok: false,
            canceled: true,
            error: None,
            file_path: None,
            content: None,
        },
        Some(path) => match fs::read_to_string(&path) {
            Ok(content) => OpenResult {
                ok: true,
                canceled: false,
                error: None,
                file_path: Some(path.to_string_lossy().to_string()),
                content: Some(content),
            },
            Err(e) => OpenResult {
                ok: false,
                canceled: false,
                error: Some(e.to_string()),
                file_path: None,
                content: None,
            },
        },
    }
}

#[tauri::command]
fn get_uninstall_info(app: AppHandle) -> UninstallInfo {
    let data_dir = default_data_dir(&app).to_string_lossy().to_string();
    let has_uninstaller = cfg!(windows) && find_windows_uninstaller().is_some();
    UninstallInfo {
        is_windows: cfg!(windows),
        is_packaged: !cfg!(debug_assertions),
        has_uninstaller,
        is_portable: cfg!(windows) && !has_uninstaller,
        data_dir: data_dir.clone(),
        default_data_dir: data_dir,
    }
}

#[tauri::command]
fn uninstall_app(app: AppHandle) -> UninstallResult {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        const DETACHED_PROCESS: u32 = 0x0000_0008;

        let app_pid = std::process::id();
        let data_dir = default_data_dir(&app);
        let config_dir = app.path().app_config_dir().ok();
        let exe_path = std::env::current_exe().ok();

        let escape_ps = |s: &str| s.replace('\'', "''");
        let safe_data = escape_ps(&data_dir.to_string_lossy());
        let safe_config = config_dir
            .as_ref()
            .map(|p| escape_ps(&p.to_string_lossy()))
            .unwrap_or_default();
        let safe_exe = exe_path
            .as_ref()
            .map(|p| escape_ps(&p.to_string_lossy()))
            .unwrap_or_default();

        // Always set cwd to %TEMP% so the spawned PowerShell process never locks the install folder
        let spawn_detached_ps = |script: &str| -> std::io::Result<std::process::Child> {
            let encoded = encode_utf16le_base64(script);
            std::process::Command::new("powershell.exe")
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-WindowStyle",
                    "Hidden",
                    "-EncodedCommand",
                    &encoded,
                ])
                .current_dir(std::env::temp_dir())
                .creation_flags(CREATE_NO_WINDOW | DETACHED_PROCESS)
                .spawn()
        };

        if let Some(uninstaller) = find_windows_uninstaller() {
            let safe_uninst = escape_ps(&uninstaller.to_string_lossy());
            let script = format!(
                r#"
$ErrorActionPreference = 'SilentlyContinue'
$appPid = {pid}
$uninst = '{uninst}'
$exe = '{exe}'
$dataDirs = @('{data}', '{cfg}', "$env:LOCALAPPDATA\com.deskwell.rust", "$env:APPDATA\com.deskwell.rust", "$env:LOCALAPPDATA\DeskWell (Rust)", "$env:APPDATA\DeskWell (Rust)") | Where-Object {{ -not [string]::IsNullOrWhiteSpace($_) }} | Select-Object -Unique
try {{ Wait-Process -Id $appPid -Timeout 15 -ErrorAction SilentlyContinue }} catch {{}}
Start-Sleep -Milliseconds 400
$proc = $null
try {{ $proc = Start-Process -FilePath $uninst -WorkingDirectory $env:TEMP -PassThru -ErrorAction Stop }} catch {{}}
if (-not $proc) {{
  try {{ $proc = Start-Process -FilePath $uninst -WorkingDirectory $env:TEMP -Verb RunAs -PassThru -ErrorAction Stop }} catch {{}}
}}
if ($proc) {{
  try {{ $proc.WaitForExit() }} catch {{}}
}}
# NSIS copies itself to %TEMP%\~nsu.tmp\Au_.exe and exits the stub immediately.
# Poll until both the EXE is gone (completed) or no uninstaller process remains (canceled).
$idlePolls = 0
for ($tick = 0; $tick -lt 180; $tick++) {{
  Start-Sleep -Seconds 1
  if ($exe -and -not (Test-Path -LiteralPath $exe)) {{
    Start-Sleep -Milliseconds 1500
    break
  }}
  $running = Get-Process -ErrorAction SilentlyContinue | Where-Object {{
    $_.ProcessName -match '^Au_' -or $_.ProcessName -match '^uninstall'
  }}
  if (-not $running) {{
    $idlePolls++
    if ($idlePolls -ge 3) {{ break }}
  }} else {{
    $idlePolls = 0
  }}
}}
# Wipe leftovers ONLY if the uninstaller actually removed the installed executable
if ($exe -and -not (Test-Path -LiteralPath $exe)) {{
  foreach ($reg in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Run', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run')) {{
    foreach ($n in @('DeskWell (Rust)', 'com.deskwell.rust', 'deskwell-rust')) {{
      Remove-ItemProperty -Path $reg -Name $n -ErrorAction SilentlyContinue
    }}
  }}
  foreach ($d in $dataDirs) {{
    if (Test-Path -LiteralPath $d) {{
      for ($i = 0; $i -lt 6; $i++) {{
        Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue
        if (-not (Test-Path -LiteralPath $d)) {{ break }}
        Start-Sleep -Milliseconds 600
      }}
    }}
  }}
  $parent = Split-Path -Parent $exe
  if ($parent -and (Test-Path -LiteralPath $parent)) {{
    $rem = Get-ChildItem -LiteralPath $parent -Force -ErrorAction SilentlyContinue
    if (-not $rem -or $rem.Count -eq 0) {{
      Remove-Item -LiteralPath $parent -Force -ErrorAction SilentlyContinue
    }}
  }}
}}
"#,
                pid = app_pid,
                uninst = safe_uninst,
                exe = safe_exe,
                data = safe_data,
                cfg = safe_config,
            );

            match spawn_detached_ps(&script) {
                Ok(_) => {
                    let app_clone = app.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(std::time::Duration::from_millis(220));
                        app_clone.exit(0);
                    });
                    return UninstallResult {
                        ok: true,
                        mode: Some("installer".into()),
                        error: None,
                    };
                }
                Err(_) => {
                    // NEVER fall through to portable deletion when an uninstaller exists!
                    return UninstallResult {
                        ok: false,
                        mode: None,
                        error: Some("Could not launch the uninstaller. Please try uninstalling from Windows Settings > Apps.".into()),
                    };
                }
            }
        }

        // Portable cleanup: disable auto-start, wait for exit, release WebView2 locks, remove data + registry + exe
        let _ = app.autolaunch().disable();
        if !safe_exe.is_empty() {
            let script = format!(
                r#"
$ErrorActionPreference = 'SilentlyContinue'
$appPid = {pid}
$exe = '{exe}'
$dataDirs = @('{data}', '{cfg}', "$env:LOCALAPPDATA\com.deskwell.rust", "$env:APPDATA\com.deskwell.rust", "$env:LOCALAPPDATA\DeskWell (Rust)", "$env:APPDATA\DeskWell (Rust)") | Where-Object {{ -not [string]::IsNullOrWhiteSpace($_) }} | Select-Object -Unique
try {{ Wait-Process -Id $appPid -Timeout 15 -ErrorAction SilentlyContinue }} catch {{}}
Start-Sleep -Milliseconds 600
foreach ($reg in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Run', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run')) {{
  foreach ($n in @('DeskWell (Rust)', 'com.deskwell.rust', 'deskwell-rust')) {{
    Remove-ItemProperty -Path $reg -Name $n -ErrorAction SilentlyContinue
  }}
}}
# Stop any lingering WebView2 helper specifically using this app's data dir
Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" -ErrorAction SilentlyContinue |
  Where-Object {{ $_.CommandLine -like '*com.deskwell.rust*' }} |
  ForEach-Object {{ Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }}
Start-Sleep -Milliseconds 400
foreach ($d in $dataDirs) {{
  if (Test-Path -LiteralPath $d) {{
    for ($i = 0; $i -lt 6; $i++) {{
      Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue
      if (-not (Test-Path -LiteralPath $d)) {{ break }}
      Start-Sleep -Milliseconds 600
    }}
  }}
}}
if ($exe -and (Test-Path -LiteralPath $exe)) {{
  for ($i = 0; $i -lt 6; $i++) {{
    Remove-Item -LiteralPath $exe -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath $exe)) {{ break }}
    Start-Sleep -Milliseconds 600
  }}
}}
"#,
                pid = app_pid,
                exe = safe_exe,
                data = safe_data,
                cfg = safe_config,
            );

            if spawn_detached_ps(&script).is_ok() {
                let app_clone = app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(220));
                    app_clone.exit(0);
                });
                return UninstallResult {
                    ok: true,
                    mode: Some("portable".into()),
                    error: None,
                };
            }
        }

        UninstallResult {
            ok: false,
            mode: None,
            error: Some("Could not start uninstaller.".into()),
        }
    }

    #[cfg(not(windows))]
    {
        let _ = app;
        UninstallResult {
            ok: false,
            mode: None,
            error: Some("In-app uninstall is supported on Windows desktop builds.".into()),
        }
    }
}

#[tauri::command]
fn show_native_notification(title: String, body: String) {
    win_native::show_toast_notification(&title, &body);
}

#[tauri::command]
fn show_reminder_window(_app: AppHandle) {
    // Intentionally does NOT unminimize or focus the main DeskWell dashboard window.
    // Reminders deliver a native Windows notification banner only.
}

fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let open_i = MenuItem::with_id(app, "open", "Open DeskWell (Rust)", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let water_i = MenuItem::with_id(app, "water", "Log water (+1 glass)", true, None::<&str>)?;
    let stand_i = MenuItem::with_id(app, "stand", "Log stand-up (+1)", true, None::<&str>)?;
    let pause_i = MenuItem::with_id(app, "toggle-pause", "Pause / Resume tracking", true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let autostart_on = app.autolaunch().is_enabled().unwrap_or(false);
    let autostart_i = CheckMenuItem::with_id(
        app,
        "autostart",
        "Start automatically with PC",
        true,
        autostart_on,
        None::<&str>,
    )?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let quit_i = MenuItem::with_id(app, "quit", "Quit DeskWell", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[&open_i, &sep1, &water_i, &stand_i, &pause_i, &sep2, &autostart_i, &sep3, &quit_i],
    )?;

    let autostart_ref = autostart_i.clone();
    if let Some(state) = app.try_state::<TrayAutoStartItem>() {
        if let Ok(mut guard) = state.0.lock() {
            *guard = Some(autostart_i.clone());
        }
    }
    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("DeskWell (Rust) — Ultra-light Screen-time & Health Companion")
        .on_menu_event(move |app_handle, event| match event.id.as_ref() {
            "open" => show_main_window(app_handle),
            "water" => {
                let _ = app_handle.emit("deskwell:tray-action", "water");
            }
            "stand" => {
                let _ = app_handle.emit("deskwell:tray-action", "stand");
            }
            "toggle-pause" => {
                let _ = app_handle.emit("deskwell:tray-action", "toggle-pause");
            }
            "autostart" => {
                let mgr = app_handle.autolaunch();
                let next = !mgr.is_enabled().unwrap_or(false);
                let _ = if next { mgr.enable() } else { mgr.disable() };
                let actual = mgr.is_enabled().unwrap_or(false);
                write_autostart_pref(app_handle, actual);
                let _ = autostart_ref.set_checked(actual);
            }
            "quit" => {
                app_handle.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    let _ = builder.build(app)?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .manage(TrayAutoStartItem(Mutex::new(None)))
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .setup(|app| {
            let handle = app.handle();
            let current_exe = std::env::current_exe()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();

            match read_autostart_pref(handle) {
                None => {
                    // Enable auto-start once on very first launch; only record marker if registration succeeded
                    if app.autolaunch().enable().is_ok() && app.autolaunch().is_enabled().unwrap_or(false) {
                        write_autostart_pref(handle, true);
                    }
                }
                Some((true, saved_exe)) => {
                    // Refresh stale Run-key path if the app was moved or updated
                    if !saved_exe.is_empty() && !saved_exe.eq_ignore_ascii_case(&current_exe) {
                        if app.autolaunch().enable().is_ok() && app.autolaunch().is_enabled().unwrap_or(false) {
                            write_autostart_pref(handle, true);
                        }
                    }
                }
                Some((false, _)) => {
                    // User explicitly disabled auto-start; respect their choice
                }
            }

            // Hide main window on boot if started with --hidden (case-insensitive)
            if std::env::args().any(|a| a.eq_ignore_ascii_case("--hidden")) {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.hide();
                }
            }
            let _ = setup_tray(handle);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_idle_time,
            get_uptime,
            get_active_app,
            get_exe_icon,
            get_autostart,
            set_autostart,
            get_app_version,
            get_storage_info,
            open_storage_folder,
            relaunch_app,
            save_text_file,
            open_backup_file,
            get_uninstall_info,
            uninstall_app,
            show_native_notification,
            show_reminder_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running DeskWell (Rust)");
}
