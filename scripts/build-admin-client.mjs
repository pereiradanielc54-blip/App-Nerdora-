// Build the independent administrator client; APIs stay on Nerdora's protected backend.
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
const out=resolve(process.argv[2]||'/tmp/nerdora-admin-dist');
await build({configFile:false,root:resolve('admin-client'),plugins:[react()],publicDir:false,build:{outDir:out,emptyOutDir:true}});
copyFileSync('public/app-icon.png',out+'/app-icon.png');
writeFileSync(out+'/manifest.webmanifest',JSON.stringify({id:'/',name:'Nerdora Admin',short_name:'Nerdora Admin',start_url:'/',scope:'/',display:'standalone',background_color:'#0c0b14',theme_color:'#7c3aed',icons:[{src:'/app-icon.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}));
writeFileSync(out+'/sw.js',`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<html lang="pt-BR"><meta name="viewport" content="width=device-width"><body style="background:#0c0b14;color:white;font:18px system-ui;padding:30px"><h1>Nerdora Admin</h1><p>Conecte-se à internet para acessar o painel.</p><a style="color:#cbaaff" href="/">Tentar novamente</a></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))});`);
