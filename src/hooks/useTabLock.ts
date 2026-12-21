import { useCallback, useEffect, useRef, useState } from 'react';

const LOCK_KEY = 'deskwell_active_tab_lock';
const CHANNEL_NAME = 'deskwell_tab_sync';
const LEASE_MS = 6000;
const HEARTBEAT_MS = 2000;

interface LockRecord {
  tabId: string;
  ts: number;
}

/**
 * Coordinates single-leader tracking across multiple open DeskWell tabs using
 * BroadcastChannel + localStorage lease heartbeats so active time is never double-counted.
 */
export function useTabLock(): {
  isLeader: boolean;
  takeLeadership: () => void;
} {
  const tabIdRef = useRef<string>(
    `tab-${Math.random().toString(36).slice(2, 10)}-${Date.now()}`
  );
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [isLeader, setIsLeader] = useState<boolean>(true);

  const readLock = (): LockRecord | null => {
    try {
      const raw = window.localStorage.getItem(LOCK_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as LockRecord;
    } catch {
      return null;
    }
  };

  const writeLock = useCallback((tabId: string) => {
    try {
      const record: LockRecord = { tabId, ts: Date.now() };
      window.localStorage.setItem(LOCK_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage failures
    }
  }, []);

  const claimLock = useCallback(
    (force = false) => {
      const myId = tabIdRef.current;
      const existing = readLock();
      const now = Date.now();

      if (
        force ||
        !existing ||
        existing.tabId === myId ||
        now - existing.ts > LEASE_MS
      ) {
        writeLock(myId);
        setIsLeader(true);
        if (force) {
          channelRef.current?.postMessage({ type: 'claim', tabId: myId });
        }
      } else {
        setIsLeader(false);
      }
    },
    [writeLock]
  );

  useEffect(() => {
    const myId = tabIdRef.current;
    claimLock(false);

    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event) => {
        const msg = event.data as { type?: string; tabId?: string };
        if (msg?.type === 'claim' && msg.tabId && msg.tabId !== myId) {
          setIsLeader(false);
        } else if (msg?.type === 'release' && msg.tabId !== myId) {
          claimLock(false);
        }
      };
    }

    const heartbeat = window.setInterval(() => {
      const existing = readLock();
      const now = Date.now();
      if (!existing || existing.tabId === myId || now - existing.ts > LEASE_MS) {
        writeLock(myId);
        setIsLeader(true);
      } else {
        setIsLeader(false);
      }
    }, HEARTBEAT_MS);

    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCK_KEY) {
        const existing = readLock();
        if (existing && existing.tabId !== myId && Date.now() - existing.ts <= LEASE_MS) {
          setIsLeader(false);
        }
      }
    };

    const release = () => {
      const existing = readLock();
      if (existing && existing.tabId === myId) {
        try {
          window.localStorage.removeItem(LOCK_KEY);
        } catch {
          // Ignore
        }
        channelRef.current?.postMessage({ type: 'release', tabId: myId });
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('beforeunload', release);

    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('beforeunload', release);
      release();
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [claimLock, writeLock]);

  const takeLeadership = useCallback(() => {
    claimLock(true);
  }, [claimLock]);

  return { isLeader, takeLeadership };
}
