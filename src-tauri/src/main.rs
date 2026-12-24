#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;
use serde::{Deserialize, Serialize};
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use tauri_plugin_autostart::ManagerExt;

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

fn find_windows_uninstaller() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let dir = exe.parent()?;
    for name in ["uninstall.exe", "Uninstall DeskWell (Rust).exe"] {
        let candidate = dir.join(name);
        if candidate.exists() {
            return Some(candidate);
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
    mgr.is_enabled().unwrap_or(false)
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
        let _ = app.autolaunch().disable();
        let data_dir = default_data_dir(&app);

        if let Some(uninstaller) = find_windows_uninstaller() {
            let launched = std::process::Command::new(uninstaller).spawn();
            if launched.is_ok() {
                let app_clone = app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(250));
                    app_clone.exit(0);
                });
                return UninstallResult {
                    ok: true,
                    mode: Some("installer".into()),
                    error: None,
                };
            }
        }

        // Portable cleanup: wait for exit, delete data directory & portable exe
        if let Ok(exe_path) = std::env::current_exe() {
            let safe_data = data_dir.to_string_lossy().replace('\'', "''");
            let safe_exe = exe_path.to_string_lossy().replace('\'', "''");
            let script = format!(
                "Start-Sleep -Seconds 2; if (Test-Path -LiteralPath '{d}') {{ Remove-Item -LiteralPath '{d}' -Recurse -Force -ErrorAction SilentlyContinue }}; if (Test-Path -LiteralPath '{e}') {{ Remove-Item -LiteralPath '{e}' -Force -ErrorAction SilentlyContinue }}",
                d = safe_data,
                e = safe_exe
            );
            let _ = std::process::Command::new("powershell.exe")
                .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &script])
                .spawn();

            let app_clone = app.clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_millis(250));
                app_clone.exit(0);
            });
            return UninstallResult {
                ok: true,
                mode: Some("portable".into()),
                error: None,
            };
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
            // Enable auto-start once on very first launch (respects later user toggles)
            let data_dir = default_data_dir(app.handle());
            let marker = data_dir.join(".autostart-initialized");
            if !marker.exists() {
                let _ = fs::create_dir_all(&data_dir);
                let _ = app.autolaunch().enable();
                let _ = fs::write(&marker, "1");
            }
            // Hide main window on boot if started with --hidden
            if std::env::args().any(|a| a == "--hidden") {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.hide();
                }
            }
            let _ = setup_tray(app.handle());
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
