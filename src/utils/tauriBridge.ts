import type {
  ActiveAppInfo,
  DesktopBackupOpenResult,
  DesktopBackupSaveResult,
  DesktopStorageInfo,
  DesktopUninstallInfo,
  DesktopUninstallResult,
  TrayAction,
} from '../types';

interface TauriGlobal {
  core?: {
    invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
  event?: {
    listen: <T = unknown>(
      event: string,
      handler: (event: { payload: T }) => void
    ) => Promise<() => void>;
  };
}

/**
 * Lightweight zero-dependency bridge for DeskWell (Rust / Tauri v2).
 * Does nothing when running inside Electron (bridge already injected by preload.cjs),
 * a web browser, or Android Capacitor.
 */
export function installTauriDesktopBridge(): void {
  if (typeof window === 'undefined') return;
  if (window.deskwellDesktop?.isDesktop) return;

  const tauri = (window as Window & { __TAURI__?: TauriGlobal }).__TAURI__;
  const invoke = tauri?.core?.invoke;
  if (typeof invoke !== 'function') return;

  const listen = tauri?.event?.listen;

  window.deskwellDesktop = {
    isDesktop: true,
    engine: 'rust',
    platform: 'win32',
    getIdleTimeSeconds: () => invoke<number>('get_idle_time').catch(() => 0),
    getSystemUptimeSeconds: () => invoke<number>('get_uptime').catch(() => 0),
    getActiveApp: () => invoke<ActiveAppInfo | null>('get_active_app').catch(() => null),
    getAutoStart: () => invoke<boolean>('get_autostart').catch(() => false),
    setAutoStart: (enabled: boolean) =>
      invoke<boolean>('set_autostart', { enabled: Boolean(enabled) }).catch(() => false),
    getStorageInfo: () => invoke<DesktopStorageInfo>('get_storage_info'),
    openStorageFolder: () => invoke<boolean>('open_storage_folder').catch(() => false),
    relaunchApp: () => {
      void invoke('relaunch_app');
    },
    getAppVersion: () => invoke<string>('get_app_version').catch(() => ''),
    saveBackupFile: (content: string, defaultFileName: string) =>
      invoke<DesktopBackupSaveResult>('save_text_file', {
        content,
        defaultFileName,
        filters: [{ name: 'DeskWell Backup', extensions: ['json'] }],
      }),
    saveTextFile: (content, defaultFileName, filters) =>
      invoke<DesktopBackupSaveResult>('save_text_file', {
        content,
        defaultFileName,
        filters: filters ?? [{ name: 'Text File', extensions: ['txt'] }],
      }),
    openBackupFile: () => invoke<DesktopBackupOpenResult>('open_backup_file'),
    getUninstallInfo: () => invoke<DesktopUninstallInfo>('get_uninstall_info'),
    uninstallApp: () => invoke<DesktopUninstallResult>('uninstall_app'),
    onTrayAction: (callback: (action: TrayAction) => void) => {
      if (typeof listen !== 'function') return () => {};
      let unlisten: (() => void) | null = null;
      let disposed = false;
      listen<TrayAction>('deskwell:tray-action', (evt) => {
        if (!disposed && evt?.payload) callback(evt.payload);
      })
        .then((fn) => {
          if (disposed) fn();
          else unlisten = fn;
        })
        .catch(() => {});
      return () => {
        disposed = true;
        unlisten?.();
      };
    },
    showReminderPopup: () => {
      // Zero extra WebView2 overhead: surface main window cleanly on reminder alerts
      void invoke('show_reminder_window');
    },
    hideReminderPopup: () => {},
  };
}
