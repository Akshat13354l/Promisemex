import { GlobalStateSnapshot, GlobalSyncEvent } from '../types/manhwa';
import { resolveSyncTransport } from '../utils/manhwaLogic';

export interface HealthStatus {
  ok?: boolean;
  syncEnabled?: boolean;
  wsEnabled?: boolean;
  aiConfigured?: boolean;
  onlineUsers?: number;
}

export async function fetchServerHealth(): Promise<HealthStatus | null> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export async function fetchGlobalState(): Promise<GlobalStateSnapshot | null> {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as GlobalStateSnapshot;
  } catch {
    return null;
  }
}

export async function postGlobalAction<TRes = unknown>(
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body?: unknown
): Promise<TRes | null> {
  try {
    const res = await fetch(url, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as TRes;
  } catch {
    return null;
  }
}

export function subscribeGlobalSync(options: {
  onEvent: (event: GlobalSyncEvent) => void;
  onReconnect: () => void;
  onStatusChange?: (connected: boolean) => void;
  onHealthResolved?: (health: HealthStatus | null) => void;
}): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let closed = false;
  let ws: WebSocket | null = null;
  let retryTimer: number | null = null;
  let pollTimer: number | null = null;
  let retryAttempt = 0;
  let hadConnectedBefore = false;

  const scheduleReconnect = () => {
    if (closed || retryTimer !== null) return;
    const delay = Math.min(12000, 1000 * Math.pow(1.6, retryAttempt));
    retryAttempt += 1;
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      connectWs();
    }, delay);
  };

  const connectWs = () => {
    if (closed || typeof WebSocket === 'undefined') return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;

    try {
      ws = new WebSocket(wsUrl);
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      retryAttempt = 0;
      options.onStatusChange?.(true);
      if (hadConnectedBefore) {
        options.onReconnect();
      }
      hadConnectedBefore = true;
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as GlobalSyncEvent;
        if (parsed && typeof parsed.type === 'string') {
          options.onEvent(parsed);
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };

    ws.onclose = () => {
      options.onStatusChange?.(false);
      if (!closed) {
        scheduleReconnect();
      }
    };
  };

  const handleVisibility = () => {
    if (!closed && !document.hidden) {
      options.onReconnect();
    }
  };

  const startPolling = () => {
    options.onStatusChange?.(true);
    pollTimer = window.setInterval(() => {
      if (!closed && !document.hidden) {
        options.onReconnect();
      }
    }, 4000);
    document.addEventListener('visibilitychange', handleVisibility);
  };

  void fetchServerHealth().then((health) => {
    if (closed) return;
    options.onHealthResolved?.(health);
    const transport = resolveSyncTransport(health);
    if (transport === 'websocket') {
      connectWs();
    } else if (transport === 'polling') {
      startPolling();
    } else {
      options.onStatusChange?.(false);
    }
  });

  return () => {
    closed = true;
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    document.removeEventListener('visibilitychange', handleVisibility);
    try {
      ws?.close();
    } catch {
      // ignore close errors
    }
  };
}
