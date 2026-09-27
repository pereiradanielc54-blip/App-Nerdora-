import {adminOptions,adminResponse} from '../../../admin-cors';
import {getD1} from "../../../../db";
import {requireAdminRequest} from "../../../admin-auth";
import {json,failure,SocialError} from "../../../social-server";
const format=(v:any)=>({MOVIE:'Filme',Movie:'Filme',movie:'Filme',SPECIAL:'Especial',Special:'Especial',special:'Especial',TV:'Série',tv:'Série',TV_SHORT:'Série curta'} as any)[v]||text(v,30);
const text=(v:any,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
const url=(v:any)=>{if(!v)return '';try{const u=new URL(v);if(u.protocol==='https:')return u.href;}catch{}throw new SocialError('Use endereços HTTPS válidos para imagens e links.');};
async function handleGET(request:Request){try{await requireAdminRequest(request);const db=getD1(),u=new URL(request.url),q=u.searchParams.get('q'),external=u.searchParams.get('external'),key=u.searchParams.get('key');
 if(external==='anilist'||external==='kitsu'){
  const id=u.searchParams.get('id');if(!id||!/^\d+$/.test(id))throw new SocialError('Informe um ID válido.');
  let data:any;
  if(external==='anilist'){
   const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),body:JSON.stringify({query:`query($id:Int){Media(id:$id,type:ANIME){id idMal title{romaji english native} synonyms description coverImage{extraLarge} bannerImage trailer{id site} seasonYear episodes format status averageScore genres externalLinks{site url type} relations{edges{relationType node{id type title{romaji english} format seasonYear episodes coverImage{large}}}}}}`,variables:{id:Number(id)}})});
   const result=await response.json() as any,a=result.data?.Media;if(!response.ok||!a)throw new SocialError('Obra indisponível na fonte.',503);
   data={source:external,id:a.id,externalId:String(a.id),title:a.title.english||a.title.romaji,alternativeTitles:[a.title.romaji,a.title.native,...(a.synonyms||[])].filter(Boolean),summary:(a.description||'').replace(/<[^>]*>/g,' '),cover:a.coverImage?.extraLarge||'',banner:a.bannerImage||'',trailer:a.trailer?.site==='youtube'?a.trailer.id:'',year:a.seasonYear,episodes:a.episodes,format:a.format,status:a.status,score:a.averageScore?String(a.averageScore/10):'—',tags:a.genres||[],meta:'',parts:(a.relations?.edges||[]).filter((e:any)=>['PREQUEL','SEQUEL','PARENT'].includes(e.relationType)&&e.node.type==='ANIME').map((e:any)=>({title:e.node.title.english||e.node.title.romaji,year:e.node.seasonYear,episodes:e.node.episodes,cover:e.node.coverImage?.large||'',format:e.node.format,relation:e.relationType})),streaming:(a.externalLinks||[]).filter((l:any)=>l.type==='STREAMING').map((l:any)=>({site:l.site,url:l.url}))};
   return json({results:[{key:`anilist:${id}`,aliases:a.idMal?[`jikan:${a.idMal}`]:[],status:'draft',version:0,data}]});
  }
  const response=await fetch(`https://kitsu.io/api/edge/anime/${id}`,{signal:AbortSignal.timeout(10000)});const result=await response.json() as any,a=result.data?.attributes;if(!response.ok||!a)throw new SocialError('Obra indisponível na fonte.',503);
  data={source:external,externalId:id,title:a.canonicalTitle,alternativeTitles:Object.values(a.titles||{}).filter(Boolean),summary:a.synopsis||'',cover:a.posterImage?.large||'',banner:a.coverImage?.large||'',trailer:a.youtubeVideoId||'',year:a.startDate?Number(a.startDate.slice(0,4)):null,episodes:a.episodeCount,format:a.subtype,status:a.status,score:a.averageRating?String(Number(a.averageRating)/10):'—',tags:[],parts:[],streaming:[],meta:''};
  return json({results:[{key:`kitsu:${id}`,aliases:[],status:'draft',version:0,data}]});
 }
 if(external==='jikan'){
  const id=u.searchParams.get('id');if(id&&!/^\d+$/.test(id))throw new SocialError('ID inválido.');
  const r=await fetch(id?`https://api.jikan.moe/v4/anime/${id}/full`:`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q||'')}&limit=15`,{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new SocialError('O catálogo externo está indisponível. Tente novamente ou cadastre manualmente.',503);const result=await r.json() as any;
  const convert=(a:any)=>({key:`jikan:${a.mal_id}`,aliases:[],status:'draft',version:0,data:{source:'jikan',externalId:String(a.mal_id),title:a.title_english||a.title,alternativeTitles:[a.title,...(a.title_synonyms||[])].filter(Boolean),summary:a.synopsis||'',cover:a.images?.webp?.large_image_url||a.images?.jpg?.large_image_url||'',banner:'',trailer:a.trailer?.youtube_id||'',year:a.year||null,episodes:a.episodes||null,format:a.type||'',status:a.status||'',score:a.score?String(a.score):'—',tags:(a.genres||[]).map((g:any)=>g.name),parts:(a.relations||[]).filter((r:any)=>['Prequel','Sequel','Parent story'].includes(r.relation)).flatMap((r:any)=>(r.entry||[]).filter((e:any)=>e.type==='anime').map((e:any)=>({title:e.name,format:'',year:null,episodes:null,cover:'',relation:r.relation}))),streaming:(a.streaming||[]).map((l:any)=>({site:l.name,url:l.url})),meta:[a.year,a.episodes?`${a.episodes} episódios`:null].filter(Boolean).join(' • ')}});
  return json({results:(id?[result.data]:result.data||[]).filter(Boolean).map(convert)});
 }
 if(key){const row=await db.prepare('SELECT * FROM catalog_entries WHERE key=? OR EXISTS (SELECT 1 FROM json_each(catalog_entries.aliases) WHERE value=?) LIMIT 1').bind(key,key).first<any>();const revisions=await db.prepare('SELECT id,version,snapshot,reason,created_at FROM catalog_revisions WHERE key=? ORDER BY version DESC LIMIT 30').bind(row?.key||key).all();return json({entry:row?{...row,data:JSON.parse(row.data),aliases:JSON.parse(row.aliases)}:null,revisions:revisions.results});}
 const rows=await db.prepare("SELECT * FROM catalog_entries WHERE (?='' OR lower(data) LIKE ?) ORDER BY updated_at DESC LIMIT 300").bind(q||'',`%${(q||'').toLowerCase()}%`).all<any>();return json({entries:rows.results.map(r=>({...r,data:JSON.parse(r.data),aliases:JSON.parse(r.aliases)}))});
}catch(e){return failure(e);}}
async function handlePOST(request:Request){try{
 const admin=await requireAdminRequest(request),b=await request.json() as any,db=getD1(),reason=text(b.reason,500);if(reason.length<3)throw new SocialError('Informe o motivo da alteração.');
 const key=text(b.key,120)||`nerdora:${crypto.randomUUID()}`;if(!/^(nerdora|anilist|jikan|kitsu):[a-zA-Z0-9_-]+$/.test(key))throw new SocialError('Identificador de obra inválido.');
 const current=await db.prepare('SELECT * FROM catalog_entries WHERE key=?').bind(key).first<any>();if(current&&Number(b.version)!==current.version)throw new SocialError('Esta obra mudou desde que você abriu. Recarregue antes de salvar.',409);
 let input=b.data,aliases=b.aliases,status=b.status;
 if(b.restoreVersion){const rev=await db.prepare('SELECT snapshot FROM catalog_revisions WHERE key=? AND version=?').bind(key,Number(b.restoreVersion)).first<any>();if(!rev)throw new SocialError('Revisão não encontrada.',404);const snapshot=JSON.parse(rev.snapshot);input=snapshot.data;aliases=snapshot.aliases;status=snapshot.status;}
 if(!input||!['draft','published','hidden'].includes(status))throw new SocialError('Preencha a obra e selecione o estado.');
 const title=text(input.title,180),summary=text(input.summary,15000);if(title.length<2)throw new SocialError('Informe o título.');if(status==='published'&&summary.length<20)throw new SocialError('Para publicar, escreva uma sinopse com pelo menos 20 caracteres.');
 if(Array.isArray(aliases)&&aliases.some((a:any)=>! /^(anilist|jikan|kitsu):\d+$/.test(a)))throw new SocialError('IDs equivalentes devem usar anilist:123, jikan:123 ou kitsu:123.');
 const cleanedAliases=[...new Set((Array.isArray(aliases)?aliases:[]).map((a:any)=>text(a,120)).filter((a:string)=>/^(anilist|jikan|kitsu):\d+$/.test(a)&&a!==key))] as string[];
 const existing=await db.prepare('SELECT key,aliases FROM catalog_entries WHERE key!=?').bind(key).all<any>();for(const entry of existing.results)if([entry.key,...JSON.parse(entry.aliases)].some(k=>[key,...cleanedAliases].includes(k)))throw new SocialError('Um destes IDs já pertence a outra obra administrada.',409);
 const number=(v:any,max=10000)=>v===''||v==null?null:Math.max(0,Math.min(max,Math.trunc(Number(v)||0)));
 const parts=(Array.isArray(input.parts)?input.parts:[]).slice(0,150).map((p:any,i:number)=>({id:-(i+1),title:text(p.title,180),format:format(p.format),year:number(p.year,2200),episodes:number(p.episodes),cover:url(p.cover),relation:text(p.relation,50)||'CONTINUAÇÃO',order:i+1})).filter((p:any)=>p.title);
 const streaming=(Array.isArray(input.streaming)?input.streaming:[]).slice(0,50).map((l:any)=>({site:text(l.site,60),url:url(l.url)})).filter((l:any)=>l.site&&l.url);
 let trailer=text(input.trailer,200);if(trailer.startsWith('https://')){const u=new URL(trailer);if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))throw new SocialError('Use um trailer do YouTube.');trailer=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.split('/').pop()||'';}if(trailer&&!/^[\w-]{11}$/.test(trailer))throw new SocialError('Informe um link ou ID válido de trailer do YouTube.');
 const [source,externalId]=key.split(':');const data={source,externalId,...(source==='anilist'?{id:Number(externalId)}:{}),title,summary,cover:url(input.cover),banner:url(input.banner),trailer,year:number(input.year,2200),episodes:number(input.episodes),status:text(input.status,60),format:format(input.format),score:text(input.score,10)||'—',tags:(input.tags||[]).slice(0,30).map((v:any)=>text(v,60)),alternativeTitles:(input.alternativeTitles||[]).slice(0,30).map((v:any)=>text(v,180)),meta:text(input.meta,240),parts,streaming,translated:true,summarySource:'Curadoria Nerdora'};
 const version=(current?.version||0)+1,snapshot=JSON.stringify({data,aliases:cleanedAliases,status});
 const save=current?db.prepare('UPDATE catalog_entries SET data=?,aliases=?,status=?,version=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE key=? AND version=?').bind(JSON.stringify(data),JSON.stringify(cleanedAliases),status,version,admin.userId,key,current.version):db.prepare('INSERT INTO catalog_entries(key,data,aliases,status,version,updated_by) VALUES(?,?,?,?,?,?)').bind(key,JSON.stringify(data),JSON.stringify(cleanedAliases),status,version,admin.userId);
 const results=await db.batch([save,db.prepare('INSERT INTO catalog_revisions(key,version,snapshot,actor_id,reason) SELECT ?,?,?,?,? WHERE changes()>0').bind(key,version,snapshot,admin.userId,reason),db.prepare("INSERT INTO admin_audit(actor_id,action,target_id,reason) SELECT ?,'catalog-save',?,? WHERE changes()>0").bind(admin.userId,key,reason)]);
 if(!results[0].meta.changes)throw new SocialError('Alteração concorrente. Recarregue a obra.',409);
 return json({ok:true,entry:{key,data,aliases:cleanedAliases,status,version}});
}catch(e){return failure(e);}}

export const OPTIONS=adminOptions;
export async function GET(request:Request){return adminResponse(request,handleGET);}
export async function POST(request:Request){return adminResponse(request,handlePOST);}
