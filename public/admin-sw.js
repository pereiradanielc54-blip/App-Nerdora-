self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Administrative responses, personal data and credentials are never cached offline.
self.addEventListener('fetch',event=>{if(event.request.mode==='navigate')event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Nerdora Admin</title><body style="background:#100b1b;color:#eee;font:18px system-ui;padding:32px"><h1>Nerdora Admin</h1><p>Conecte-se à internet para administrar a plataforma.</p><a href="/admin" style="color:#bca0ff">Tentar novamente</a></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}})))});
