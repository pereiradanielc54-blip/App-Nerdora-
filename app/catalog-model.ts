export type CatalogEntry={key:string;data:any;aliases:string[];status:string;version:number};
export const catalogKey=(work:any)=>work.catalogKey||`${work.source||"local"}:${work.id||work.externalId||work.title}`;
export function applyCatalog(items:any[],entries:CatalogEntry[],query="",includeManual=true){
 const byKey=new Map<string,CatalogEntry>();for(const e of entries)for(const k of [e.key,...e.aliases])byKey.set(k,e);
 const result:any[]=[],seen=new Set<string>();
 const add=(w:any)=>{const key=catalogKey(w);if(!seen.has(key)){seen.add(key);result.push(w);}};
 for(const original of items){const e=byKey.get(catalogKey(original));if(e){if(e.status==="published")add({...e.data,catalogKey:e.key,managed:true,translated:true});}else add(original);}
 if(includeManual)for(const e of entries){if(e.status!=="published")continue;const match=!query||[e.data.title,...(e.data.tags||[]),...(e.data.alternativeTitles||[])].join(" ").toLowerCase().includes(query.toLowerCase());if(match)add({...e.data,catalogKey:e.key,managed:true,translated:true});}
 return result;
}
