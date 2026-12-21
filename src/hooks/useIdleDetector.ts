import { useEffect, useRef, useState } from 'react';

interface NativeIdleDetector {
  userState: 'active' | 'idle';
  screenState: 'locked' | 'unlocked';
  start(options: { threshold: number; signal?: AbortSignal }): Promise<void>;
  addEventListener(type: 'change', listener: () => void): void;
  removeEventListener(type: 'change', listener: () => void): void;
}

interface NativeIdleDetectorConstructor {
  new (): NativeIdleDetector;
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export interface IdleState {
  isIdle: boolean;
  lastActivityTs: number;
  usingNativeApi: boolean;
}

/**
 * Tracks user idle state using the browser Idle Detection API when available
 * and already permitted, otherwise falls back cleanly to mouse, keyboard,
 * pointer, scroll, and visibilitychange events with timestamp comparisons.
 */
export function useIdleDetector(thresholdMinutes: number): IdleState {
  const [isIdle, setIsIdle] = useState(false);
  const [usingNativeApi, setUsingNativeApi] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const thresholdMs = Math.max(60_000, thresholdMinutes * 60_000);

  // Event-based fallback (always runs as safety net and when native API is unavailable)
  useEffect(() => {
    const markActive = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      setIsIdle(false);
    };

    // Throttle noisy pointermove/mousemove updates to at most once every 2s
    let lastTouch = 0;
    const handlePointer = () => {
      const now = Date.now();
      if (now - lastTouch >= 2000) {
        lastTouch = now;
        markActive();
      }
    };

    const checkDesktopIdle = () => {
      const desktopBridge = window.deskwellDesktop;
      if (!desktopBridge?.getIdleTimeSeconds) return false;
      setUsingNativeApi(true);
      desktopBridge
        .getIdleTimeSeconds()
        .then((idleSeconds) => {
          const idleNow = idleSeconds * 1000 >= thresholdMs;
          setIsIdle(idleNow);
          if (!idleNow) {
            lastActivityRef.current = Date.now();
          }
        })
        .catch(() => {
          const elapsed = Date.now() - lastActivityRef.current;
          setIsIdle(elapsed >= thresholdMs);
        });
      return true;
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (checkDesktopIdle()) return;
        // Returning to tab counts as user presence check
        const elapsed = Date.now() - lastActivityRef.current;
        setIsIdle(elapsed >= thresholdMs);
      }
    };

    // Check immediately if running inside the desktop wrapper
    checkDesktopIdle();

    window.addEventListener('mousemove', handlePointer, { passive: true });
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('scroll', handlePointer, { passive: true });
    window.addEventListener('wheel', handlePointer, { passive: true });
    window.addEventListener('touchstart', markActive, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    const checkInterval = window.setInterval(() => {
      if (checkDesktopIdle()) return;

      if (!usingNativeApi) {
        const elapsed = Date.now() - lastActivityRef.current;
        setIsIdle(elapsed >= thresholdMs);
      }
    }, 5000);

    return () => {
      window.removeEventListener('mousemove', handlePointer);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('scroll', handlePointer);
      window.removeEventListener('wheel', handlePointer);
      window.removeEventListener('touchstart', markActive);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(checkInterval);
    };
  }, [thresholdMs, usingNativeApi]);

  // Attempt native Idle Detection API if supported and already granted
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const DetectorCtor = (window as unknown as { IdleDetector?: NativeIdleDetectorConstructor })
      .IdleDetector;

    if (!DetectorCtor || !navigator.permissions) {
      return;
    }

    let detector: NativeIdleDetector | null = null;
    const onChange = () => {
      if (!detector || !active) return;
      const idleNow = detector.userState === 'idle' || detector.screenState === 'locked';
      setIsIdle(idleNow);
      if (!idleNow) {
        lastActivityRef.current = Date.now();
      }
    };

    (async () => {
      try {
        const perm = await navigator.permissions.query({
          name: 'idle-detection' as PermissionName,
        });
        if (!active || perm.state !== 'granted') return;

        detector = new DetectorCtor();
        detector.addEventListener('change', onChange);
        await detector.start({
          threshold: Math.max(60_000, thresholdMs),
          signal: controller.signal,
        });
        if (active) setUsingNativeApi(true);
      } catch {
        // Gracefully remain on event-based fallback
        if (active) setUsingNativeApi(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
      detector?.removeEventListener('change', onChange);
    };
  }, [thresholdMs]);

  return {
    isIdle,
    lastActivityTs: lastActivityRef.current,
    usingNativeApi,
  };
}
