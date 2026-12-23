import { useCallback, useEffect, useMemo, useState } from 'react';

export type NotifPermission = 'granted' | 'denied' | 'default' | 'unsupported';

function readPermission(): NotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as NotifPermission;
}

/**
 * Wraps the Web Notifications API with safe fallback when permission is denied or unsupported.
 */
export function useNotifications() {
  const [permission, setPermission] = useState<NotifPermission>(readPermission);

  useEffect(() => {
    const sync = () => setPermission(readPermission());
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  const requestPermission = useCallback(async (): Promise<NotifPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result as NotifPermission);
      return result as NotifPermission;
    } catch {
      const fallback = readPermission();
      setPermission(fallback);
      return fallback;
    }
  }, []);

  const sendNotification = useCallback(
    (title: string, body: string, onClick?: () => void): boolean => {
      if (readPermission() !== 'granted') return false;
      try {
        const notification = new Notification(title, {
          body,
          icon: './icon-192.png',
          tag: 'deskwell-reminder',
          requireInteraction: true,
        });
        notification.onclick = () => {
          try {
            window.focus();
          } catch {
            // Ignore focus restrictions
          }
          onClick?.();
          notification.close();
        };
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  return useMemo(
    () => ({
      permission,
      requestPermission,
      sendNotification,
    }),
    [permission, requestPermission, sendNotification]
  );
}
