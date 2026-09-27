"use client";

import {useEffect,useRef,useState} from "react";
import {CheckCircle2,ChevronLeft,CloudDownload,FileJson,Link2,Play,RefreshCw,Settings,ShieldCheck,Smartphone,Upload} from "lucide-react";
import {socialFetch} from "./social-ui";

type SyncLists={planned:string[];watching:string[];completed:string[]};
type CatalogWork={
  title:string;
  episodes?:number;
  alternativeTitles?:string[];
  [key:string]:any;
};
type SyncProgress={
  anime_title:string;
  provider:string;
  media_id:string;
  episode:number;
  total_episodes:number;
  progress_percent:number;
  status:"started"|"watching"|"completed"|string;
  source:string;
  updated_at:string;
};
type ImportItem={
  title:string;
  provider:string;
  mediaId:string;
  episode:number;
  totalEpisodes:number;
  progressPercent:number;
  status:"started"|"watching"|"completed";
  source:string;
};
type ParsedImport={items:ImportItem[];matched:number;unmatched:number;unmatchedTitles:string[]};

const overallProgress=(item:Pick<SyncProgress,"status"|"episode"|"total_episodes"|"progress_percent">)=>{
  const episodePercent=Math.max(0,Math.min(100,Number(item.progress_percent)||0));
  if(item.status==="completed")return 100;
  if(item.total_episodes>0&&item.episode>0)return Math.max(0,Math.min(100,Math.round(((Math.max(0,item.episode-1)+(episodePercent/100))/item.total_episodes)*100)));
  return episodePercent;
};

const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const aliases=(work:CatalogWork)=>[work.title,...(Array.isArray(work.alternativeTitles)?work.alternativeTitles:[]),...(Array.isArray((work as any).titles)?(work as any).titles:[])].filter((x):x is string=>typeof x==="string"&&x.trim().length>1);

function catalogMatcher(catalog:CatalogWork[]){
  const exact=new Map<string,CatalogWork>();
  const aliasRows:{key:string;work:CatalogWork}[]=[];
  for(const work of catalog){
    for(const alias of aliases(work)){
      const key=normalize(alias);
      if(!key)continue;
      if(!exact.has(key))exact.set(key,work);
      if(key.length>=8)aliasRows.push({key,work});
    }
  }
  const match=(raw:string)=>{
    const key=normalize(raw);
    if(!key)return null;
    const direct=exact.get(key);
    if(direct)return direct;
    if(key.length<10)return null;
    const candidates=aliasRows.filter(row=>row.key.length>=10&&(row.key===key||row.key.includes(key)||key.includes(row.key)));
    if(!candidates.length)return null;
    candidates.sort((a,b)=>Math.abs(a.key.length-key.length)-Math.abs(b.key.length-key.length));
    const best=candidates[0];
    const distance=Math.abs(best.key.length-key.length);
    return distance<=Math.max(8,Math.round(best.key.length*.22))?best.work:null;
  };
  return {match,exact};
}

const percentage=(value:unknown)=>{
  const n=Number(value);
  if(!Number.isFinite(n))return 0;
  return Math.max(0,Math.min(100,Math.round(n<=1?n*100:n)));
};
const episodeNumber=(value:unknown)=>{
  const n=Math.trunc(Number(value));
  return Number.isFinite(n)?Math.max(0,Math.min(10000,n)):0;
};

function parseSyncJson(payload:any,catalog:CatalogWork[]):ParsedImport{
  const {match}=catalogMatcher(catalog);
  const candidates:{rawTitle:string;provider:string;mediaId:string;episode:number;progressPercent:number;episodeWatched:boolean;source:string}[]=[];
  const unmatchedTitles=new Set<string>();

  const walk=(value:any)=>{
    if(!value)return;
    if(Array.isArray(value)){for(const item of value)walk(item);return;}
    if(typeof value!=="object")return;
    const seriesTitle=typeof value.seriesTitle==="string"?value.seriesTitle.trim():"";
    if(seriesTitle){
      candidates.push({
        rawTitle:seriesTitle,
        provider:"Crunchyroll",
        mediaId:String(value.episodeId||value.mediaId||"").slice(0,120),
        episode:episodeNumber(value.episodeNumber),
        progressPercent:percentage(value.progress),
        episodeWatched:value.fullyWatched===true||value.watched===true,
        source:"history-json",
      });
    }
    for(const [key,child] of Object.entries(value)){
      if(key==="authorizedHistoryScans")continue;
      if(typeof child==="object"&&child!==null)walk(child);
    }
  };
  walk(payload);

  const scans=Array.isArray(payload?.authorizedHistoryScans)?payload.authorizedHistoryScans:[];
  for(const scan of scans){
    const raw=Array.isArray(scan?.items)?scan.items.filter((x:any)=>typeof x==="string").map((x:string)=>x.trim()).filter(Boolean):[];
    const positions:{index:number;work:CatalogWork}[]=[];
    raw.forEach((text:string,index:number)=>{
      const work=match(text);
      if(work)positions.push({index,work});
    });
    const compact=positions.filter((row,index)=>index===0||positions[index-1].work.title!==row.work.title||positions[index-1].index!==row.index);
    compact.forEach((row,index)=>{
      const end=index+1<compact.length?compact[index+1].index:Math.min(raw.length,row.index+14);
      const segment=raw.slice(row.index,end);
      let episode=0;
      let episodeWatched=false;
      for(const text of segment){
        const m=text.match(/(?:^|\b)(?:continuar\s*:\s*)?e(?:p(?:is[oó]dio)?)?\s*0*(\d{1,4})(?:\b|$)/i);
        if(m)episode=Math.max(episode,episodeNumber(m[1]));
        if(/(?:status do epis[oó]dio.*assistido|^assistido$|\bwatched\b)/i.test(text))episodeWatched=true;
      }
      candidates.push({
        rawTitle:row.work.title,
        provider:String(scan?.provider||"Crunchyroll").slice(0,50),
        mediaId:"",
        episode,
        progressPercent:episodeWatched?100:episode?1:0,
        episodeWatched,
        source:"authorized-history",
      });
    });
  }

  const playback=Array.isArray(payload?.playbackHistory)?payload.playbackHistory:[];
  for(const item of playback){
    const rawTitle=typeof item?.seriesTitle==="string"?item.seriesTitle:typeof item?.title==="string"?item.title:"";
    if(!rawTitle)continue;
    candidates.push({
      rawTitle,
      provider:String(item?.provider||"Streaming").slice(0,50),
      mediaId:String(item?.mediaId||"").slice(0,120),
      episode:episodeNumber(item?.episodeNumber||item?.episode),
      progressPercent:percentage(item?.progress??item?.progressPercent),
      episodeWatched:item?.watched===true||item?.status==="completed",
      source:"media-session",
    });
  }

  const best=new Map<string,ImportItem>();
  let unmatched=0;
  for(const candidate of candidates){
    const work=match(candidate.rawTitle);
    if(!work){
      unmatched++;
      if(candidate.rawTitle.length>2&&unmatchedTitles.size<250)unmatchedTitles.add(candidate.rawTitle);
      continue;
    }
    const total=episodeNumber(work.episodes);
    const completeSeries=total>0&&candidate.episode>=total&&(candidate.episodeWatched||candidate.progressPercent>=90);
    const item:ImportItem={
      title:work.title,
      provider:candidate.provider,
      mediaId:candidate.mediaId,
      episode:candidate.episode,
      totalEpisodes:total,
      progressPercent:candidate.episodeWatched?Math.max(90,candidate.progressPercent):candidate.progressPercent,
      status:completeSeries?"completed":candidate.episode||candidate.progressPercent?"watching":"started",
      source:candidate.source,
    };
    const prior=best.get(work.title);
    const score=(x:ImportItem)=>(x.status==="completed"?1_000_000:0)+x.episode*1000+x.progressPercent;
    if(!prior||score(item)>score(prior))best.set(work.title,item);
  }

  return {items:[...best.values()],matched:best.size,unmatched,unmatchedTitles:[...unmatchedTitles]};
}

export function NerdoraSettings({back,openSync}:{back:()=>void;openSync:()=>void}){
  return <section className="nerdora-settings">
    <button className="sync-back" onClick={back}><ChevronLeft/> Voltar ao perfil</button>
    <header><Settings/><div><small>CONFIGURAÇÕES</small><h1>Configurações</h1><p>Recursos conectados à sua conta Nerdora.</p></div></header>
    <button className="settings-sync-entry" onClick={openSync}>
      <span><RefreshCw/></span>
      <div><b>Nerdora Sync</b><small>Sincronize automaticamente o que você assiste com suas listas.</small></div>
      <strong>›</strong>
    </button>
  </section>;
}

export function NerdoraSyncPanel({catalog,onListsChange,back}:{catalog:CatalogWork[];onListsChange:(lists:SyncLists)=>void;back:()=>void}){
  const [enabled,setEnabled]=useState(false);
  const [progress,setProgress]=useState<SyncProgress[]>([]);
  const [busy,setBusy]=useState("");
  const [message,setMessage]=useState("");
  const [importResult,setImportResult]=useState<ParsedImport|null>(null);
  const input=useRef<HTMLInputElement>(null);

  const load=async()=>{
    try{
      const data=await socialFetch("/api/sync");
      setEnabled(!!data.settings?.enabled);
      setProgress(Array.isArray(data.progress)?data.progress:[]);
    }catch(e){setMessage(e instanceof Error?e.message:"Não foi possível carregar o Nerdora Sync.");}
  };
  useEffect(()=>{load();},[]);

  const toggle=async()=>{
    const next=!enabled;
    setBusy("toggle");setMessage("");
    try{
      await socialFetch("/api/sync",{enabled:next},"PUT");
      setEnabled(next);
      setMessage(next?"Sincronização automática ativada. No APK, o Android poderá enviar reproduções detectadas ao Nerdora.":"Sincronização automática desativada.");
    }catch(e){setMessage(e instanceof Error?e.message:"Não foi possível alterar a sincronização.");}
    finally{setBusy("");}
  };

  const importFile=async(file?:File)=>{
    if(!file)return;
    setBusy("import");setMessage("");setImportResult(null);
    try{
      const payload=JSON.parse(await file.text());
      let parsed=parseSyncJson(payload,catalog);
      if(parsed.unmatchedTitles.length){
        try{
          const resolved=await socialFetch("/api/sync/resolve",{titles:parsed.unmatchedTitles},"POST");
          if(Array.isArray(resolved.works)&&resolved.works.length)parsed=parseSyncJson(payload,[...catalog,...resolved.works]);
        }catch{}
      }
      setImportResult(parsed);
      if(!parsed.items.length){
        setMessage("Nenhum título do arquivo pôde ser ligado com segurança ao catálogo atual do Nerdora.");
        return;
      }
      const data=await socialFetch("/api/sync",{items:parsed.items},"POST");
      if(data.lists)onListsChange(data.lists);
      setMessage(`${data.imported||parsed.items.length} anime(s) sincronizado(s). Os concluídos foram para Assistidos e os demais para Assistindo.`);
      await load();
    }catch(e){
      setMessage(e instanceof SyntaxError?"Este arquivo não é um JSON válido.":e instanceof Error?e.message:"Não foi possível importar o histórico.");
    }finally{
      setBusy("");
      if(input.current)input.current.value="";
    }
  };

  return <section className="nerdora-sync-page">
    <button className="sync-back" onClick={back}><ChevronLeft/> Configurações</button>
    <header className="sync-hero">
      <span><RefreshCw/></span>
      <div><small>NERDORA SYNC</small><h1>Seu progresso acompanha você</h1><p>O Nerdora Sync liga reproduções compatíveis ao catálogo Nerdora e mantém suas listas e episódios atualizados.</p></div>
    </header>

    <section className="sync-feature-card">
      <div className="sync-feature-icon"><Smartphone/></div>
      <div className="sync-feature-copy"><b>Sincronização automática</b><p>Quando o Nerdora estiver instalado como APK, ele poderá receber do Android os metadados de mídia disponibilizados pelo streaming e atualizar seu progresso.</p><small>Sem senhas, cookies, áudio ou vídeo.</small></div>
      <button className={enabled?"sync-toggle active":"sync-toggle"} aria-pressed={enabled} disabled={busy==="toggle"} onClick={toggle}><i/><span>{enabled?"Ativada":"Desativada"}</span></button>
    </section>

    <section className="sync-import-card">
      <div><CloudDownload/><span><b>Importar histórico</b><p>Enquanto a versão nativa é incorporada ao APK, você já pode importar um JSON exportado pelo Nerdora Sync. O arquivo é comparado com o catálogo antes de qualquer alteração.</p></span></div>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={e=>importFile(e.target.files?.[0])}/>
      <button disabled={busy==="import"} onClick={()=>input.current?.click()}><Upload/>{busy==="import"?"Analisando...":"Escolher arquivo JSON"}</button>
      {importResult&&<div className="sync-import-result"><span><CheckCircle2/> {importResult.matched} título(s) reconhecido(s)</span>{importResult.unmatched>0&&<span>{importResult.unmatched} registro(s) não vinculados automaticamente</span>}{importResult.unmatchedTitles.length>0&&<details><summary>Ver não reconhecidos</summary>{importResult.unmatchedTitles.slice(0,30).map(title=><small key={title}>{title}</small>)}{importResult.unmatchedTitles.length>30&&<small>+ {importResult.unmatchedTitles.length-30} outros não reconhecidos</small>}</details>}</div>}
    </section>

    {message&&<p className="sync-message" role="status">{message}</p>}

    <section className="sync-privacy"><ShieldCheck/><div><b>Privacidade por padrão</b><p>A sincronização diária foi preparada para usar somente informações de reprodução disponibilizadas pelo Android. A importação histórica continua sendo uma ação separada e iniciada por você.</p></div></section>

    <section className="sync-history">
      <header><div><FileJson/><span><b>Progresso sincronizado</b><small>{progress.length} obra(s)</small></span></div><button onClick={load} aria-label="Atualizar progresso"><RefreshCw/></button></header>
      {progress.length?<div>{progress.map(item=><article key={item.anime_title}><span className={item.status==="completed"?"done":""}>{item.status==="completed"?<CheckCircle2/>:<Play/>}</span><div><b>{item.anime_title}</b><small>{item.provider||"Nerdora Sync"}{item.episode? ` · Episódio ${item.episode}${item.total_episodes?` de ${item.total_episodes}`:""}`:""}</small><i><em style={{width:`${overallProgress(item)}%`}}/></i></div><strong>{item.status==="completed"?"Assistido":item.status==="watching"?"Assistindo":"Iniciado"}</strong></article>)}</div>:<p className="sync-empty">Nenhum progresso sincronizado ainda.</p>}
    </section>
  </section>;
}

export function NerdoraSyncProgressCard({title}:{title:string}){
  const [item,setItem]=useState<SyncProgress|null>(null);
  useEffect(()=>{
    let active=true;
    socialFetch(`/api/sync?title=${encodeURIComponent(title)}`).then(data=>{if(active)setItem(data.progress?.[0]||null);}).catch(()=>{});
    return()=>{active=false;};
  },[title]);
  if(!item)return null;
  const episodePercent=Math.max(0,Math.min(100,Number(item.progress_percent)||0));
  const overallPercent=overallProgress(item);
  return <section className="anime-sync-card">
    <header><span><Link2/></span><div><b>Nerdora Sync</b><small>{item.provider||"Progresso sincronizado"}</small></div><strong>{item.status==="completed"?"Assistido":"Assistindo"}</strong></header>
    <div><span>{item.episode?`Episódio ${item.episode}${item.total_episodes?` de ${item.total_episodes}`:""}${item.status!=="completed"&&episodePercent>1?` · episódio ${episodePercent}%`:""}`:"Progresso detectado"}</span><b>{overallPercent}% da obra</b></div>
    <i><em style={{width:`${overallPercent}%`}}/></i>
  </section>;
}
