import {getD1} from "../../../db";
import {socialIdentity,json,failure,SocialError,limit} from "../../social-server";

type SyncStatus="started"|"watching"|"completed";
type SyncItem={
  title?:unknown;
  provider?:unknown;
  mediaId?:unknown;
  episode?:unknown;
  totalEpisodes?:unknown;
  progressPercent?:unknown;
  status?:unknown;
  source?:unknown;
};

const cleanText=(value:unknown,max=180)=>typeof value==="string"?value.trim().slice(0,max):"";
const cleanInt=(value:unknown,min:number,max:number)=>{
  const n=Math.trunc(Number(value));
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):0;
};
const parseList=(value:unknown)=>{
  try{
    const parsed=typeof value==="string"?JSON.parse(value):value;
    return Array.isArray(parsed)?[...new Set(parsed.filter((x):x is string=>typeof x==="string").map(x=>x.trim().slice(0,180)).filter(Boolean))].slice(0,1500):[];
  }catch{return [] as string[];}
};

async function ensureTables(){
  const db=getD1();
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS nerdora_sync_settings (
      user_id TEXT PRIMARY KEY NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS nerdora_sync_progress (
      user_id TEXT NOT NULL,
      anime_title TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT '',
      media_id TEXT NOT NULL DEFAULT '',
      episode INTEGER NOT NULL DEFAULT 0,
      total_episodes INTEGER NOT NULL DEFAULT 0,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'started',
      source TEXT NOT NULL DEFAULT 'nerdora-sync',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, anime_title)
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_nerdora_sync_progress_user_updated ON nerdora_sync_progress(user_id, updated_at)"),
  ]);
}

function normalizeStatus(value:unknown,episode:number,total:number,percent:number):SyncStatus{
  const raw=cleanText(value,30).toLowerCase();
  if(raw==="completed"||raw==="watched"||raw==="assistido")return total>0&&episode>=total?"completed":"watching";
  if(total>0&&episode>=total&&percent>=90)return "completed";
  if(episode>0||percent>0||raw==="watching")return "watching";
  return "started";
}

export async function GET(request:Request){
  try{
    const identity=await socialIdentity(request);
    await ensureTables();
    const db=getD1();
    const url=new URL(request.url);
    const title=cleanText(url.searchParams.get("title"),180);
    const settings=await db.prepare("SELECT enabled,updated_at FROM nerdora_sync_settings WHERE user_id=?").bind(identity.userId).first<any>();
    const progress=title
      ? await db.prepare("SELECT anime_title,provider,media_id,episode,total_episodes,progress_percent,status,source,updated_at FROM nerdora_sync_progress WHERE user_id=? AND anime_title=? LIMIT 1").bind(identity.userId,title).all<any>()
      : await db.prepare("SELECT anime_title,provider,media_id,episode,total_episodes,progress_percent,status,source,updated_at FROM nerdora_sync_progress WHERE user_id=? ORDER BY updated_at DESC LIMIT 100").bind(identity.userId).all<any>();
    return json({settings:{enabled:!!settings?.enabled,updatedAt:settings?.updated_at||null},progress:progress.results||[]});
  }catch(e){return failure(e);}
}

export async function PUT(request:Request){
  try{
    const identity=await socialIdentity(request);
    await limit(identity.userId,"sync-settings",20);
    await ensureTables();
    const body=await request.json() as any;
    const enabled=body?.enabled===true?1:0;
    await getD1().prepare(`INSERT INTO nerdora_sync_settings(user_id,enabled,updated_at)
      VALUES(?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET enabled=excluded.enabled,updated_at=CURRENT_TIMESTAMP`)
      .bind(identity.userId,enabled).run();
    return json({ok:true,enabled:!!enabled});
  }catch(e){return failure(e);}
}

export async function POST(request:Request){
  try{
    const identity=await socialIdentity(request);
    await limit(identity.userId,"sync-import",12);
    await ensureTables();
    const body=await request.json() as any;
    if(!Array.isArray(body?.items))throw new SocialError("Nenhum item válido foi enviado.");
    const incoming=(body.items as SyncItem[]).slice(0,1500);
    const normalized=incoming.map(item=>{
      const title=cleanText(item.title,180);
      const provider=cleanText(item.provider,50);
      const mediaId=cleanText(item.mediaId,120);
      const episode=cleanInt(item.episode,0,10000);
      const totalEpisodes=cleanInt(item.totalEpisodes,0,10000);
      const progressPercent=cleanInt(item.progressPercent,0,100);
      const status=normalizeStatus(item.status,episode,totalEpisodes,progressPercent);
      const source=cleanText(item.source,50)||"nerdora-sync";
      return {title,provider,mediaId,episode,totalEpisodes,progressPercent,status,source};
    }).filter(item=>item.title);

    if(!normalized.length)throw new SocialError("Nenhum anime do catálogo foi reconhecido.");

    const best=new Map<string,(typeof normalized)[number]>();
    const score=(x:(typeof normalized)[number])=>(x.status==="completed"?1_000_000:0)+x.episode*1000+x.progressPercent;
    for(const item of normalized){
      const previous=best.get(item.title);
      if(!previous||score(item)>score(previous))best.set(item.title,item);
    }

    const db=getD1();
    const row=await db.prepare("SELECT planned,watching,completed FROM user_lists WHERE user_id=?").bind(identity.userId).first<any>();
    let planned=parseList(row?.planned),watching=parseList(row?.watching),completed=parseList(row?.completed);
    const imported:string[]=[];

    for(const item of best.values()){
      const existing=await db.prepare("SELECT episode,total_episodes,progress_percent,status FROM nerdora_sync_progress WHERE user_id=? AND anime_title=?").bind(identity.userId,item.title).first<any>();
      const existingEpisode=Number(existing?.episode||0);
      const existingPercent=Number(existing?.progress_percent||0);
      const existingTotal=Number(existing?.total_episodes||0);
      const existingCompleted=existing?.status==="completed"||completed.includes(item.title);

      let episode=Math.max(existingEpisode,item.episode);
      let totalEpisodes=Math.max(existingTotal,item.totalEpisodes);
      let progressPercent=item.episode>existingEpisode?item.progressPercent:item.episode<existingEpisode?existingPercent:Math.max(existingPercent,item.progressPercent);
      let status:SyncStatus=existingCompleted?"completed":normalizeStatus(item.status,episode,totalEpisodes,progressPercent);
      if(status==="completed")progressPercent=Math.max(progressPercent,100);

      planned=planned.filter(title=>title!==item.title);
      watching=watching.filter(title=>title!==item.title);
      completed=completed.filter(title=>title!==item.title);
      if(status==="completed")completed.push(item.title);
      else watching.push(item.title);

      const today=new Date().toISOString().slice(0,10);
      const completedEpisodes=status==="completed"
        ? episode
        : progressPercent>=90
          ? episode
          : Math.max(0,episode-1);
      await db.batch([
        db.prepare(`INSERT INTO nerdora_sync_progress(user_id,anime_title,provider,media_id,episode,total_episodes,progress_percent,status,source,updated_at)
          VALUES(?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
          ON CONFLICT(user_id,anime_title) DO UPDATE SET
            provider=CASE WHEN excluded.provider!='' THEN excluded.provider ELSE provider END,
            media_id=CASE WHEN excluded.media_id!='' THEN excluded.media_id ELSE media_id END,
            episode=CASE WHEN excluded.episode>episode THEN excluded.episode ELSE episode END,
            total_episodes=CASE WHEN excluded.total_episodes>total_episodes THEN excluded.total_episodes ELSE total_episodes END,
            progress_percent=CASE
              WHEN excluded.episode>episode THEN excluded.progress_percent
              WHEN excluded.episode=episode AND excluded.progress_percent>progress_percent THEN excluded.progress_percent
              ELSE progress_percent END,
            status=CASE WHEN status='completed' OR excluded.status='completed' THEN 'completed' ELSE excluded.status END,
            source=excluded.source,
            updated_at=CURRENT_TIMESTAMP`)
          .bind(identity.userId,item.title,item.provider,item.mediaId,episode,totalEpisodes,progressPercent,status,item.source),
        db.prepare(`INSERT INTO library_details(user_id,title,episodes,started_at,completed_at)
          VALUES(?,?,?,?,?)
          ON CONFLICT(user_id,title) DO UPDATE SET
            episodes=CASE WHEN excluded.episodes>episodes THEN excluded.episodes ELSE episodes END,
            started_at=COALESCE(started_at,excluded.started_at),
            completed_at=CASE WHEN excluded.completed_at IS NOT NULL THEN COALESCE(completed_at,excluded.completed_at) ELSE completed_at END`)
          .bind(identity.userId,item.title,completedEpisodes,today,status==="completed"?today:null),
      ]);
      imported.push(item.title);
    }

    planned=[...new Set(planned)];
    watching=[...new Set(watching.filter(title=>!completed.includes(title)))];
    completed=[...new Set(completed)];

    await db.prepare(`INSERT INTO user_lists(user_id,planned,watching,completed,updated_at)
      VALUES(?,?,?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET planned=excluded.planned,watching=excluded.watching,completed=excluded.completed,updated_at=CURRENT_TIMESTAMP`)
      .bind(identity.userId,JSON.stringify(planned),JSON.stringify(watching),JSON.stringify(completed)).run();

    return json({ok:true,imported:imported.length,titles:imported,lists:{planned,watching,completed}});
  }catch(e){return failure(e);}
}
