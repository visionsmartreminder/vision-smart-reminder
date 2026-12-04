const CACHE = 'vision-v4-lifecycle';
const appHome = new URL(self.registration.scope);

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('vision-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

function appUrl(value) {
  if (typeof value === 'string') {
    try {
      const url = new URL(value, appHome);
      if (url.origin === appHome.origin && url.pathname.startsWith(appHome.pathname)) {
        return url.href;
      }
    } catch {
      return appHome.href;
    }
  }
  return appHome.href;
}

self.addEventListener('push', event => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    payload = null;
  }

  const title = typeof payload?.title === 'string' && payload.title
    ? payload.title
    : 'Vision Smart Reminder';
  const body = typeof payload?.body === 'string'
    ? payload.body
    : 'Open the app to review your reminders.';
  const icon = typeof payload?.icon === 'string'
    ? appUrl(payload.icon)
    : new URL('icon-192.png', appHome).href;
  const tag = typeof payload?.tag === 'string' || typeof payload?.tag === 'number'
    ? String(payload.tag)
    : undefined;

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon,
    tag,
    data: { url: appUrl(payload?.url) }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = appUrl(event.notification.data?.url);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => client.url === url);
    if (existing) return existing.focus();
    return self.clients.openWindow(url);
  })());
});
