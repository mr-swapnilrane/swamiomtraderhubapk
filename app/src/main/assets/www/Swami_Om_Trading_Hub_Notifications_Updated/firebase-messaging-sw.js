
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyBrE09PwqlsUi32R32lgHohgwKhmlnimLs',
  authDomain: 'swami-om-trader-hub.firebaseapp.com',
  projectId: 'swami-om-trader-hub',
  storageBucket: 'swami-om-trader-hub.firebasestorage.app',
  messagingSenderId: '434299923651',
  appId: '1:434299923651:web:e83e21ea436eec63118676'
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const notification = payload.notification || {};

  const title =
    notification.title ||
    data.title ||
    'Swami Om Trading Hub';

  const body =
    notification.body ||
    data.body ||
    'A new trading update is available.';

  const url =
    data.url ||
    (payload.fcmOptions && payload.fcmOptions.link) ||
    '/';

  return self.registration.showNotification(title, {
    body: body,
    icon: '/assets/logo.jpg',
    badge: '/assets/logo.jpg',
    data: { url: url },
    tag: data.tag || 'swami-trade-update',
    renotify: true
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const target =
    event.notification.data?.url ||
    '/';

  event.waitUntil((async () => {
    const windows = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();

        if ('navigate' in client) {
          await client.navigate(target);
        }

        return;
      }
    }

    await clients.openWindow(target);
  })());
});
