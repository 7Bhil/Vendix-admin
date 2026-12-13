self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Vendix Admin',
    body: 'Nouveau message reçu.',
    url: '/messages',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || parsed.message || payload.body,
        url: parsed.url || payload.url,
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        let hasVisibleWindow = false;
        for (const client of clientList) {
          if (client.visibilityState === 'visible') {
            hasVisibleWindow = true;
          }
          client.postMessage({ type: 'VENDIX_ADMIN_PUSH_RECEIVED', payload });
        }
        if (hasVisibleWindow) return undefined;
        return self.registration.showNotification(payload.title, {
          body: payload.body,
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          data: { url: payload.url },
        });
      }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/messages';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.navigate?.(targetUrl);
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
