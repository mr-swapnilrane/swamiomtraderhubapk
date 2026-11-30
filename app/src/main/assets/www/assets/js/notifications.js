(()=>{
 const cfg=window.SWAMI_CONFIG||{}, $=id=>document.getElementById(id);
 const bell=$('notificationBell'),panel=$('notificationPanel'),list=$('notificationList'),count=$('notificationCount'),enable=$('enablePush');
 if(!bell||!cfg.API_URL)return;
 const seenKey='swami_seen_notifications';
 let notifications=[];
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function load(){
  try{
   const r=await fetch(cfg.API_URL+'?action=listNotifications',{cache:'no-store'});
   const j=await r.json();if(!j.ok)throw new Error('Unable to load');
   notifications=j.notifications||[];
   const seen=JSON.parse(localStorage.getItem(seenKey)||'[]');
   const unread=notifications.filter(n=>!seen.includes(n.id)).length;
   count.textContent=unread>99?'99+':String(unread);count.classList.toggle('hidden',unread===0);
   list.innerHTML=notifications.map(n=>`<article class="notification-item"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><a href="${esc(n.url||'index.html')}">View update →</a></article>`).join('')||'<p class="notification-empty">No notifications yet. New published trades and learning PDFs will appear here.</p>';
  }catch(e){list.innerHTML='<p class="notification-empty">Notifications are temporarily unavailable.</p>';}
 }
 bell.onclick=()=>{panel.classList.toggle('hidden');if(!panel.classList.contains('hidden')){localStorage.setItem(seenKey,JSON.stringify(notifications.map(n=>n.id)));count.classList.add('hidden');}};
 const close=$('closeNotifications');if(close)close.onclick=()=>panel.classList.add('hidden');
 document.addEventListener('click',e=>{if(!e.target.closest('.notification-area'))panel.classList.add('hidden')});
 async function loadFirebase(){
  const f=cfg.FIREBASE||{};
  if(!f.apiKey||f.apiKey.startsWith('YOUR_')||!f.vapidKey||f.vapidKey.startsWith('YOUR_'))throw new Error('Firebase settings are not configured yet.');
  const loadScript=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)});
  if(!window.firebase){await loadScript('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');await loadScript('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');}
  if(!firebase.apps.length)firebase.initializeApp(f);
  return firebase.messaging();
 }
 if(enable)enable.onclick=async()=>{
  try{
   if(!('serviceWorker'in navigator)||!('Notification'in window))throw new Error('This browser does not support push notifications.');
   const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('Notification permission was not granted.');
   const messaging=await loadFirebase();
   const registration=await navigator.serviceWorker.register('/firebase-messaging-sw.js');
   const token=await messaging.getToken({vapidKey:cfg.FIREBASE.vapidKey,serviceWorkerRegistration:registration});
   if(!token)throw new Error('Could not create a push subscription.');
   const response=await fetch(cfg.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'subscribePush',token})});
   const result=await response.json();if(!result.ok)throw new Error(result.error||'Subscription failed.');
   enable.textContent='Browser notifications enabled';enable.disabled=true;
   alert('You are subscribed to Swami Om Trading Hub notifications.');
  }catch(e){alert(e.message||'Unable to enable notifications.');}
 };
 load();setInterval(load,60000);
})();
