
(() => {
  const cfg = window.SWAMI_CONFIG || {};
  const $ = id => document.getElementById(id);

  const bell = $('notificationBell');
  const panel = $('notificationPanel');
  const list = $('notificationList');
  const count = $('notificationCount');
  const enable = $('enablePush');

  if (!bell || !panel || !list || !count || !cfg.API_URL) {
    return;
  }

  let notifications = [];
  let currentToken = null;
  let messagingInstance = null;

  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  // Each browser token has its own read/unread storage.
  function getSeenKey() {
    return 'swami_seen_notifications_' +
      (currentToken ? currentToken.slice(-20) : 'no_device');
  }

  function getSeenNotifications() {
    try {
      return JSON.parse(localStorage.getItem(getSeenKey()) || '[]');
    } catch (e) {
      return [];
    }
  }

  function updateCount() {
    const seen = getSeenNotifications();

    const unread = notifications.filter(
      n => !seen.includes(n.id)
    ).length;

    count.textContent = unread > 99 ? '99+' : String(unread);
    count.classList.toggle('hidden', unread === 0);
  }

  function showEmpty(message) {
    notifications = [];
    list.innerHTML =
      '<p class="notification-empty">' + esc(message) + '</p>';
    updateCount();
  }

  // Load Firebase libraries.
  async function loadFirebase() {
    const f = cfg.FIREBASE || {};

    if (
      !f.apiKey ||
      f.apiKey.startsWith('YOUR_') ||
      !f.vapidKey ||
      f.vapidKey.startsWith('YOUR_')
    ) {
      throw new Error('Firebase settings are not configured.');
    }

    function loadScript(src) {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');

        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(
          new Error('Unable to load Firebase library.')
        );

        document.head.appendChild(script);
      });
    }

    if (!window.firebase) {
      await loadScript(
        'https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js'
      );
    }

    if (!window.firebase.messaging) {
      await loadScript(
        'https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js'
      );
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(f);
    }

    messagingInstance = firebase.messaging();

    return messagingInstance;
  }


  // Get this browser's FCM token.
  async function getBrowserToken() {
    if (
      !('serviceWorker' in navigator) ||
      !('Notification' in window)
    ) {
      throw new Error(
        'This browser does not support push notifications.'
      );
    }

    if (Notification.permission !== 'granted') {
      return null;
    }

    const messaging = await loadFirebase();

    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js'
    );

    const token = await messaging.getToken({
      vapidKey: cfg.FIREBASE.vapidKey,
      serviceWorkerRegistration: registration
    });

    if (!token) {
      throw new Error('Could not create a push subscription.');
    }

    return token;
  }


  // Register or refresh this browser subscription.
  async function registerThisBrowser() {
    const token = await getBrowserToken();

    if (!token) return null;

    const response = await fetch(cfg.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action: 'subscribePush',
        token: token
      })
    });

    const result = await response.json();

    if (!result.ok) {
      throw new Error(
        result.error || 'Subscription failed.'
      );
    }

    currentToken = token;

    return token;
  }


  // Load notifications only for this subscribed browser.
  async function load() {
    if (!currentToken) {
      showEmpty(
        'Enable notifications on this browser to receive new updates.'
      );
      return;
    }

    try {
      const url =
        cfg.API_URL +
        '?action=listNotifications&token=' +
        encodeURIComponent(currentToken);

      const response = await fetch(url, {
        cache: 'no-store'
      });

      const result = await response.json();

      if (!result.ok) {
        throw new Error(
          result.error || 'Unable to load notifications.'
        );
      }

      notifications = result.notifications || [];

      list.innerHTML = notifications.map(n => `
        <article class="notification-item">
          <b>${esc(n.title)}</b>
          <p>${esc(n.body)}</p>
          <a
            href="${esc(n.url || 'index.html')}"
            class="notification-view-link"
            data-url="${esc(n.url || 'index.html')}"
          >
            View update →
          </a>
        </article>
      `).join('') ||
        '<p class="notification-empty">No new notifications yet.</p>';

      updateCount();

    } catch (error) {
      console.error('Notification load error:', error);

      list.innerHTML =
        '<p class="notification-empty">Notifications are temporarily unavailable.</p>';
    }
  }


  // Mark only this browser's notifications as read.
  function markNotificationsRead() {
    const ids = notifications.map(n => n.id);

    localStorage.setItem(
      getSeenKey(),
      JSON.stringify(ids)
    );

    updateCount();
  }


  // Notification item click.
  list.addEventListener('click', function(e) {
    const link = e.target.closest('.notification-view-link');

    if (!link) return;

    e.preventDefault();

    const url = new URL(
      link.dataset.url,
      window.location.origin
    );

    panel.classList.add('hidden');

    if (url.href === window.location.href) {
      window.location.reload();
    } else {
      window.location.href = url.href;
    }
  });


  // Bell click.
  bell.onclick = () => {
    panel.classList.toggle('hidden');

    if (!panel.classList.contains('hidden')) {
      markNotificationsRead();
    }
  };


  // Close notification panel.
  const close = $('closeNotifications');

  if (close) {
    close.onclick = () => {
      panel.classList.add('hidden');
    };
  }


  document.addEventListener('click', e => {
    if (!e.target.closest('.notification-area')) {
      panel.classList.add('hidden');
    }
  });


  // Enable notifications button.
  if (enable) {
    enable.onclick = async () => {
      try {
        if (
          !('serviceWorker' in navigator) ||
          !('Notification' in window)
        ) {
          throw new Error(
            'This browser does not support push notifications.'
          );
        }

        const permission =
          await Notification.requestPermission();

        if (permission !== 'granted') {
          throw new Error(
            'Notification permission was not granted.'
          );
        }

        const token = await registerThisBrowser();

        if (!token) {
          throw new Error(
            'Could not register this browser.'
          );
        }

        enable.textContent = 'Browser notifications enabled';
        enable.disabled = true;

        await load();

        alert(
          'You are subscribed to Swami Om Trading Hub notifications.'
        );

      } catch (error) {
        console.error(error);

        alert(
          error.message ||
          'Unable to enable notifications.'
        );
      }
    };
  }


  // Restore subscription when this browser already has permission.
  async function restoreSubscription() {
    if (
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const token = await registerThisBrowser();

        if (token) {
          if (enable) {
            enable.textContent =
              'Browser notifications enabled';

            enable.disabled = true;
          }

          await load();
          return;
        }
      } catch (error) {
        console.error(
          'Could not restore notification subscription:',
          error
        );
      }
    }

    if (enable) {
      enable.textContent = 'Enable Notifications';
      enable.disabled = false;
    }

    showEmpty(
      'Enable notifications on this browser to receive new updates.'
    );
  }


  // Initial load.
  restoreSubscription();


  // Refresh while page is visible.
  setInterval(() => {
    if (!document.hidden && currentToken) {
      load();
    }
  }, 15000);


  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && currentToken) {
      load();
    }
  });

})();
