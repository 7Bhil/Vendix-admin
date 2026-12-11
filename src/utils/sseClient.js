import { USE_MOCK } from '../api/adminService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Ouvre un flux SSE authentifié pour l'administration via fetch (Bearer token dans les headers).
 * Zéro polling : le serveur pousse un événement uniquement lorsqu'un commerçant écrit.
 */
export function connectAdminSseStream(path, { onEvent }) {
  if (USE_MOCK) {
    return () => {};
  }

  let closed = false;
  let controller = null;
  let reconnectTimer = null;
  let retryDelayMs = 2000;
  const MAX_RETRY_DELAY_MS = 30000;

  const scheduleReconnect = () => {
    if (closed) return;
    const delay = retryDelayMs;
    retryDelayMs = Math.min(retryDelayMs * 2, MAX_RETRY_DELAY_MS);
    reconnectTimer = window.setTimeout(() => {
      if (!closed) {
        void start();
      }
    }, delay);
  };

  const start = async () => {
    if (closed) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }

    const token = localStorage.getItem('vendix_admin_token');
    if (!token) return;

    controller = new AbortController();

    try {
      const response = await fetch(`${API_URL}${path}`, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        if (response.status !== 401 && response.status !== 403) {
          scheduleReconnect();
        }
        return;
      }

      retryDelayMs = 2000;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const dataLines = chunk
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());

          if (dataLines.length === 0) continue;
          const raw = dataLines.join('\n');
          try {
            const parsed = JSON.parse(raw);
            if (parsed?.type && parsed.type !== 'PING') {
              onEvent?.(parsed);
            }
          } catch {
            // Ignorer les trames non-JSON
          }
        }
      }

      scheduleReconnect();
    } catch {
      if (!closed) {
        scheduleReconnect();
      }
    }
  };

  const handleOnline = () => {
    if (!closed) {
      retryDelayMs = 2000;
      controller?.abort();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      void start();
    }
  };

  window.addEventListener('online', handleOnline);
  void start();

  return () => {
    closed = true;
    window.removeEventListener('online', handleOnline);
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    controller?.abort();
  };
}
