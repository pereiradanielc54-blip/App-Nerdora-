import {getD1} from "../db";
const normalized=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
// Verify exact titles against provider metadata; never accept client-provided genres.
export async function isekaiCount(titles:string[],verify=true){
 const db=getD1(),cached=(await db.prepare("SELECT title,isekai FROM anime_classification").all<{title:string;isekai:number}>()).results;
 const known=new Map(cached.map(r=>[r.title,r.isekai]));let checks=0;
 for(const title of titles){if(!verify||known.has(title)||checks>=2)continue;checks++;
  try{const r=await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=5`,{signal:AbortSignal.timeout(5000)});if(!r.ok)continue;const data=await r.json() as any;
   const exact=(data.data||[]).find((a:any)=>[a.title,a.title_english,a.title_japanese,...(a.titles||[]).map((x:any)=>x.title)].filter(Boolean).some((s:string)=>normalized(s)===normalized(title)));
   if(!exact)continue;const isekai=[...(exact.themes||[]),...(exact.genres||[])].some((g:any)=>g.name==="Isekai")?1:0;
   await db.prepare("INSERT INTO anime_classification(title,isekai,provider_id) VALUES(?,?,?) ON CONFLICT(title) DO UPDATE SET isekai=excluded.isekai,provider_id=excluded.provider_id").bind(title,isekai,String(exact.mal_id)).run();known.set(title,isekai);
  }catch{/* A provider outage must not prevent a user from saving their list. */}
 }
 return titles.filter(t=>known.get(t)===1).length;
}
