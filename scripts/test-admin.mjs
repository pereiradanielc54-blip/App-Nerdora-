// Isolated integration checks: no real accounts, production bindings or external requests.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';
const sql=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
const prepare=(query)=>{let args=[];const stmt={bind(...a){args=a;return stmt;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){const r=sql.prepare(query).run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}};return stmt;};
const db={prepare,async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const files=new Map();const bucket={async put(k,data){files.set(k,data);},async get(k){if(!files.has(k))return null;return {body:files.get(k),writeHttpMetadata(h){h.set('Content-Type','image/png');}};},async delete(k){files.delete(k);}};
const context=vm.createContext({Error,console,Request,Response,Headers,FormData,File,URL,Date,crypto,setTimeout,Uint8Array});
const mods=new Map();
async function moduleAt(path){if(mods.has(path))return mods.get(path);let m;
 if(path.endsWith('/db'))m=new vm.SyntheticModule(['getD1','getMediaBucket'],function(){this.setExport('getD1',()=>db);this.setExport('getMediaBucket',()=>bucket);},{context});
 else if(path.endsWith('/app/firebase-server'))m=new vm.SyntheticModule(['requireFirebaseIdentity'],function(){this.setExport('requireFirebaseIdentity',async req=>{const id=req.headers.get('authorization')?.replace('Bearer ','');if(!['alice','owner','unverified'].includes(id))throw Error('unauthorized');return {userId:id,email:id==='alice'?'alice@example.test':'pereiradanielc54@gmail.com',displayName:id,photoUrl:'',emailVerified:id!=='unverified'};});},{context});
 else if(path.endsWith('/app/chatgpt-auth'))m=new vm.SyntheticModule(['getChatGPTUser'],function(){this.setExport('getChatGPTUser',async()=>null);},{context});
 else {const filename=path+'.ts';m=new vm.SourceTextModule(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,{context,identifier:filename,importModuleDynamically:async spec=>{const dep=await moduleAt(resolve(dirname(filename),spec));if(dep.status==='linked')await dep.evaluate();return dep;}});}
 mods.set(path,m);await m.link((spec,ref)=>moduleAt(resolve(dirname(ref.identifier||path+'.ts'),spec)));return m;
}
async function route(name){const m=await moduleAt(resolve('app/api/'+name+'/route'));if(m.status==='linked')await m.evaluate();return m.namespace;}
const request=(who,method='GET',body,url='https://test.local/api')=>new Request(url,{method,headers:{...(who?{Authorization:'Bearer '+who}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
async function result(r,status=200){assert.equal(r.status,status,await r.clone().text());return r.json();}
const catalog=await route('admin/catalog'),overview=await route('admin/overview'),publicCatalog=await route('catalog'),links=await route('admin/links/manage'),publicLinks=await route('links'),users=await route('admin/users/action'),moderation=await route('admin/social');
await result(await overview.GET(request(null)),401);
await result(await overview.GET(request('alice')),403);
await result(await overview.GET(request('unverified')),403);
assert.equal(sql.prepare('SELECT count(*) n FROM admin_roles').get().n,0);
await result(await overview.GET(request('owner')));
assert.equal(sql.prepare('SELECT role FROM admin_roles WHERE user_id=?').get('owner').role,'owner');
const seed={key:'jikan:21',aliases:['anilist:21'],status:'draft',version:0,reason:'Teste da curadoria',data:{title:'Obra de teste',summary:'Uma sinopse revisada e correta para a obra.',cover:'https://example.test/cover.png',parts:[{title:'Segunda temporada',year:2003}],streaming:[{site:'Plataforma',url:'https://example.test/watch'}],tags:['Aventura']}};
await result(await catalog.POST(request('alice','POST',seed)),403);
let entry=(await result(await catalog.POST(request('owner','POST',seed)))).entry;
assert.equal((await result(await publicCatalog.GET())).entries.length,0);
entry=(await result(await catalog.POST(request('owner','POST',{...entry,status:'published',reason:'Publicar revisão'})))).entry;
assert.equal(entry.version,2);assert.equal((await result(await publicCatalog.GET())).entries[0].data.title,'Obra de teste');
await result(await catalog.POST(request('owner','POST',{...seed,status:'published'})),409);
await result(await catalog.POST(request('owner','POST',{...seed,key:'kitsu:77',aliases:['anilist:21']})),409);
await result(await catalog.POST(new Request('https://test.local/api',{method:'POST',headers:{Authorization:'Bearer owner',Origin:'https://evil.test','Content-Type':'application/json'},body:JSON.stringify({...entry,reason:'Outra origem'})})),403);
const model=await moduleAt(resolve('app/catalog-model'));await model.evaluate();
const sources=[{source:'anilist',id:21,title:'Wrong'},{source:'jikan',externalId:'21',title:'Duplicate'}];
const overlay=model.namespace.applyCatalog(sources,[entry]);assert.equal(overlay.length,1);assert.equal(overlay[0].title,'Obra de teste');assert.equal(overlay[0].managed,true);
entry=(await result(await catalog.POST(request('owner','POST',{...entry,status:'hidden',reason:'Ocultar teste'})))).entry;
assert.equal(model.namespace.applyCatalog(sources,[entry]).length,0);assert.equal(Object.keys((await result(await publicCatalog.GET())).entries[0].data).length,0);
entry=(await result(await catalog.POST(request('owner','POST',{...entry,restoreVersion:2,reason:'Restaurar publicação'})))).entry;assert.equal(entry.status,'published');assert.equal(entry.version,4);
const link={animeKey:'jikan:21',animeTitle:'Obra de teste',platform:'Plataforma',url:'https://example.test/watch',status:'approved',reason:'Link conferido'};
await result(await links.POST(request('owner','POST',link)));let linkId=sql.prepare('SELECT id FROM streaming_link_submissions').get().id;
assert.equal((await result(await publicLinks.GET(request(null,'GET',null,'https://test.local/?animeKey=jikan:21')))).links.length,1);
await result(await links.POST(request('owner','POST',{...link,id:linkId,status:'rejected'})));
const removed=await result(await publicLinks.GET(request(null,'GET',null,'https://test.local/?animeKey=jikan:21')));assert.equal(removed.links.length,0);assert(removed.suppressed.includes(link.url));
await result(await links.POST(request('owner','POST',{...link,id:linkId})));assert.equal((await result(await publicLinks.GET(request(null,'GET',null,'https://test.local/?animeKey=jikan:21')))).suppressed.length,0);
for(const id of ['alice','duplicate']){sql.prepare('INSERT INTO users(id,email,display_name) VALUES(?,?,?)').run(id,'alice@example.test',id);sql.prepare('INSERT INTO user_profiles(user_id,username,public_name) VALUES(?,?,?)').run(id,id,id);}
assert.equal((await result(await overview.GET(request('owner')))).counts.users,1);
for(const section of ['users','links','reports','audit','ledger'])await result(await overview.GET(request('owner','GET',null,'https://test.local/?section='+section)));
const form=new FormData();form.set('action','coins');form.set('email','alice');form.set('amount','10');form.set('reason','Presente de teste');
const adminReq=new Request('https://test.local/api',{method:'POST',headers:{Authorization:'Bearer owner',Accept:'application/json'},body:form});await result(await users.POST(adminReq));assert.equal(sql.prepare("SELECT coins FROM user_profiles WHERE user_id='alice'").get().coins,10);
const modForm=new FormData();modForm.set('action','suspend');modForm.set('id','alice');modForm.set('reason','Teste de moderação');await result(await moderation.POST(new Request('https://test.local/api',{method:'POST',headers:{Authorization:'Bearer owner',Accept:'application/json'},body:modForm})));assert.equal(sql.prepare("SELECT suspended FROM social_settings WHERE user_id='alice'").get().suspended,1);
console.log('PASS: administrator identity, permissions, catalog drafts/publish/hide/restore, duplicate aliases, conflicts, origin protection, public overlay, link approval/removal, counts, coins and moderation.');
const dedicatedOrigin='https://nerdora-admin.pereiradanielc54.chatgpt.site';
const preflight=await catalog.OPTIONS(new Request('https://test.local/api',{method:'OPTIONS',headers:{Origin:dedicatedOrigin}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),dedicatedOrigin);
assert.equal((await catalog.OPTIONS(new Request('https://test.local/api',{method:'OPTIONS',headers:{Origin:'https://evil.test'}}))).status,403);
const cross=await overview.GET(new Request('https://test.local/api',{headers:{Origin:dedicatedOrigin,Authorization:'Bearer owner'}}));assert.equal(cross.status,200);assert.equal(cross.headers.get('Access-Control-Allow-Origin'),dedicatedOrigin);
for(const action of ['grant_frame','revoke_frame','grant_all']){const f=new FormData();f.set('action',action);f.set('userId','alice');f.set('email','wrong@example.test');f.set('frame','fenix');f.set('reason','Presente de teste');const r=await users.POST(new Request('https://test.local/api',{method:'POST',headers:{Authorization:'Bearer owner',Accept:'application/json',Origin:dedicatedOrigin},body:f}));await result(r);assert.equal(r.headers.get('Access-Control-Allow-Origin'),dedicatedOrigin);const owned=JSON.parse(sql.prepare("SELECT owned_frames FROM user_profiles WHERE user_id='alice'").get().owned_frames);assert.equal(owned.includes('fenix'),action!=='revoke_frame');if(action==='grant_all')assert.equal(owned.length,30);}
console.log('PASS: dedicated administrator origin, preflight allowlist, exact recipient, frame gifts/revocation and all 30 frames.');
