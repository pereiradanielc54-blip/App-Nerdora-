import {socialIdentity,json,failure,SocialError,limit} from "../../../social-server";

const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const clean=(value:unknown)=>typeof value==="string"?value.trim().slice(0,180):"";

type ResolvedWork={
  title:string;
  episodes:number;
  source:"anilist";
  externalId:string;
  alternativeTitles:string[];
  cover?:string;
};

function choose(input:string,media:any[]):any|null{
  if(!Array.isArray(media)||!media.length)return null;
  const target=normalize(input);
  const rows=media.map(item=>({
    item,
    titles:[item?.title?.english,item?.title?.romaji,item?.title?.native].filter((x):x is string=>typeof x==="string"&&x.trim()).map(normalize),
  }));
  const exact=rows.find(row=>row.titles.includes(target));
  if(exact)return exact.item;
  const contains=rows.find(row=>row.titles.some(t=>t.length>=8&&target.length>=8&&(t.includes(target)||target.includes(t))));
  if(contains)return contains.item;
  const targetWords=new Set(target.split(" ").filter(word=>word.length>2));
  let best:any=null,bestScore=0;
  for(const row of rows){
    for(const title of row.titles){
      const words=new Set(title.split(" ").filter(word=>word.length>2));
      const union=new Set([...targetWords,...words]);
      const intersection=[...targetWords].filter(word=>words.has(word)).length;
      const score=union.size?intersection/union.size:0;
      if(score>bestScore){bestScore=score;best=row.item;}
    }
  }
  return bestScore>=0.72?best:null;
}

export async function POST(request:Request){
  try{
    const identity=await socialIdentity(request);
    await limit(identity.userId,"sync-resolve",6);
    const body=await request.json() as any;
    if(!Array.isArray(body?.titles))throw new SocialError("Lista de títulos inválida.");
    const titles=[...new Set(body.titles.map(clean).filter(Boolean))].slice(0,250);
    if(!titles.length)return json({works:[]});

    const works:ResolvedWork[]=[];
    for(let offset=0;offset<titles.length;offset+=10){
      const batch=titles.slice(offset,offset+10);
      const vars:Record<string,string>={};
      const definitions:string[]=[];
      const fields:string[]=[];
      batch.forEach((title,index)=>{
        vars[`q${index}`]=title;
        definitions.push(`$q${index}:String`);
        fields.push(`r${index}:Page(page:1,perPage:3){media(type:ANIME,search:$q${index},isAdult:false){id episodes title{english romaji native} coverImage{large}}}`);
      });
      const query=`query(${definitions.join(",")}){${fields.join("\n")}}`;
      const response=await fetch("https://graphql.anilist.co",{
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({query,variables:vars}),
      });
      if(!response.ok)continue;
      const data:any=await response.json();
      batch.forEach((input,index)=>{
        const selected=choose(input,data?.data?.[`r${index}`]?.media||[]);
        if(!selected)return;
        const alternatives=[selected.title?.english,selected.title?.romaji,selected.title?.native,input]
          .filter((x):x is string=>typeof x==="string"&&x.trim())
          .map(x=>x.trim());
        const title=selected.title?.english||selected.title?.romaji||selected.title?.native||input;
        works.push({
          title,
          episodes:Math.max(0,Math.trunc(Number(selected.episodes)||0)),
          source:"anilist",
          externalId:String(selected.id||""),
          alternativeTitles:[...new Set(alternatives)],
          cover:selected.coverImage?.large||undefined,
        });
      });
    }
    const unique=new Map<string,ResolvedWork>();
    for(const work of works)unique.set(`${work.source}:${work.externalId||normalize(work.title)}`,work);
    return json({works:[...unique.values()]});
  }catch(e){return failure(e);}
}
