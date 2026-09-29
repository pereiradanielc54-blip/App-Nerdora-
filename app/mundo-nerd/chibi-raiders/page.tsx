"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {onAuthStateChanged} from "firebase/auth";
import {auth} from "../../firebase";

const GAME_ORIGIN = "https://raw.githack.com";
const GAME_URL = GAME_ORIGIN + "/pereiradanielc54-blip/Nerdora-player/chibi-raiders-live/builds/v10.0.2.html?embed=nerdora";
const PROTOCOL = 1;

type NerdoraGameProfile = {
  userId: string;
  username: string;
  publicName: string;
  photoUrl: string;
  featuredAchievement: string | null;
};

const absoluteUrl=(value?:string)=>{if(!value)return "";try{return new URL(value,window.location.origin).href}catch{return ""}};

export default function ChibiRaidersHost(){
  const iframeRef=useRef<HTMLIFrameElement>(null);
  const revision=useRef(0);
  const profileRef=useRef<NerdoraGameProfile|null>(null);
  const cloudSave=useRef<any>(null);
  const syncing=useRef(false);
  const pendingSave=useRef<any>(null);
  const lastAchievements=useRef("");
  const [status,setStatus]=useState("Conectando ao Nerdora...");
  const [profile,setProfile]=useState<NerdoraGameProfile|null>(null);

  const goBack=useCallback(()=>{
    const stored=sessionStorage.getItem("nerdora:chibi-return");
    const returnTo=stored?.startsWith("/")&&!stored.startsWith("//")?stored:"/mundo-nerd?tab=games";
    sessionStorage.removeItem("nerdora:chibi-return");
    window.location.replace(returnTo);
  },[]);

  const sendContext=useCallback(()=>{
    const p=profileRef.current;
    if(!p||!iframeRef.current?.contentWindow)return;
    iframeRef.current.contentWindow.postMessage({type:"NERDORA_CHIBI_CONTEXT",protocol:PROTOCOL,detail:{profile:p,cloudSave:cloudSave.current,cloudRevision:revision.current}},GAME_ORIGIN);
  },[]);

  const syncAchievements=useCallback(async(raw:unknown)=>{
    const achievements=Array.isArray(raw)?[...new Set(raw.filter((x):x is string=>typeof x==="string").map(x=>x.slice(0,80)))].sort():[];
    const sig=achievements.join("|");if(sig===lastAchievements.current)return;lastAchievements.current=sig;
    try{
      const token=await auth.currentUser?.getIdToken();if(!token)throw new Error("Sessão Nerdora indisponível.");
      const res=await fetch("/api/profile/game-achievements",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({source:"chibi-raiders",achievements})});
      const data:any=await res.json();if(!res.ok)throw new Error(data.error||"Falha ao sincronizar conquistas.");
      setStatus(data.added?.length?"Nova conquista adicionada ao perfil Nerdora.":"Perfil e conquistas sincronizados.");
    }catch(error){lastAchievements.current="";setStatus(error instanceof Error?error.message:"Falha ao sincronizar conquistas.");}
  },[]);

  const flushSave=useCallback(async()=>{
    if(syncing.current||!pendingSave.current)return;
    const save=pendingSave.current;pendingSave.current=null;syncing.current=true;
    try{
      const token=await auth.currentUser?.getIdToken();if(!token)throw new Error("Sessão Nerdora indisponível.");
      const res=await fetch("/api/games/chibi-raiders/save",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({expectedRevision:revision.current,save})});
      const data:any=await res.json();
      if(res.status===409){
        const fresh=await fetch("/api/games/chibi-raiders/save",{headers:{Authorization:`Bearer ${token}`},cache:"no-store"});const c:any=await fresh.json();
        if(fresh.ok){revision.current=Number(c.revision||0);cloudSave.current=c.save||null;sendContext();}
        pendingSave.current=save;
      }else if(!res.ok)throw new Error(data.error||"Falha ao salvar na nuvem.");
      else{
        revision.current=Number(data.revision||revision.current);cloudSave.current=save;
        iframeRef.current?.contentWindow?.postMessage({type:"NERDORA_CHIBI_SAVE_ACK",protocol:PROTOCOL,detail:{revision:revision.current,savedAt:Number(data.savedAt||Date.now())}},GAME_ORIGIN);
        setStatus("Progresso salvo na nuvem Nerdora.");
      }
    }catch(error){pendingSave.current=save;setStatus(error instanceof Error?error.message:"Save em nuvem temporariamente indisponível.");}
    finally{syncing.current=false;if(pendingSave.current)window.setTimeout(flushSave,1200);}
  },[sendContext]);

  const queueSave=useCallback((save:any)=>{if(!save||typeof save!=="object")return;pendingSave.current=save;window.setTimeout(flushSave,250)},[flushSave]);
  const postGame=useCallback((type:string,detail:any)=>{
    iframeRef.current?.contentWindow?.postMessage({type,protocol:PROTOCOL,detail},GAME_ORIGIN);
  },[]);

  const arenaRequest=useCallback(async(type:string,detail:any={})=>{
    try{
      const token=await auth.currentUser?.getIdToken();if(!token)throw new Error("Sessão Nerdora indisponível.");
      let response:Response;
      if(type==="NERDORA_CHIBI_ARENA_REQUEST"){
        const kind=encodeURIComponent(String(detail?.kind||"status"));
        response=await fetch("/api/games/chibi-raiders/arena?kind="+kind,{headers:{Authorization:"Bearer "+token},cache:"no-store"});
      }else{
        const action=type==="NERDORA_CHIBI_ARENA_DEFENSE"?"defense":type==="NERDORA_CHIBI_ARENA_CHALLENGE"?"challenge":"result";
        const body=action==="defense"?{action,defense:detail?.defense}:action==="challenge"?{action,opponentId:detail?.opponentId}:{action,battleId:detail?.battleId,token:detail?.token,won:!!detail?.won};
        response=await fetch("/api/games/chibi-raiders/arena",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(body)});
      }
      const data:any=await response.json();
      const normalize=(value:any):any=>{
        if(Array.isArray(value))return value.map(normalize);
        if(value&&typeof value==="object"){
          const out:any={};for(const [k,v] of Object.entries(value))out[k]=normalize(v);
          if(typeof out.photoUrl==="string"&&out.photoUrl)out.photoUrl=absoluteUrl(out.photoUrl);
          return out;
        }
        return value;
      };
      const normalized=normalize(data);
      if(!response.ok)normalized.error=normalized.error||"A Arena Online não respondeu.";
      const reply=type==="NERDORA_CHIBI_ARENA_REQUEST"?"NERDORA_CHIBI_ARENA_DATA":type==="NERDORA_CHIBI_ARENA_DEFENSE"?"NERDORA_CHIBI_ARENA_DEFENSE_ACK":type==="NERDORA_CHIBI_ARENA_CHALLENGE"?"NERDORA_CHIBI_ARENA_CHALLENGE_DATA":"NERDORA_CHIBI_ARENA_RESULT_DATA";
      postGame(reply,normalized);
      if(type==="NERDORA_CHIBI_ARENA_RESULT"&&response.ok)setStatus("Resultado da Arena sincronizado com o Ranking Nerdora.");
    }catch(error){
      const reply=type==="NERDORA_CHIBI_ARENA_REQUEST"?"NERDORA_CHIBI_ARENA_DATA":type==="NERDORA_CHIBI_ARENA_DEFENSE"?"NERDORA_CHIBI_ARENA_DEFENSE_ACK":type==="NERDORA_CHIBI_ARENA_CHALLENGE"?"NERDORA_CHIBI_ARENA_CHALLENGE_DATA":"NERDORA_CHIBI_ARENA_RESULT_DATA";
      postGame(reply,{error:error instanceof Error?error.message:"Arena Online indisponível."});
    }
  },[postGame]);

  useEffect(()=>{
    let active=true;
    const unsubscribe=onAuthStateChanged(auth,async user=>{
      if(!active)return;
      if(!user){sessionStorage.setItem("nerdora:returnTo",window.location.pathname+window.location.search);window.location.replace("/login");return}
      try{
        const token=await user.getIdToken();
        const [profileRes,saveRes]=await Promise.all([
          fetch("/api/profile",{headers:{Authorization:`Bearer ${token}`},cache:"no-store"}),
          fetch("/api/games/chibi-raiders/save",{headers:{Authorization:`Bearer ${token}`},cache:"no-store"}),
        ]);
        const pdata:any=await profileRes.json();const sdata:any=await saveRes.json();
        if(!profileRes.ok)throw new Error(pdata.error||"Perfil indisponível.");
        const p=pdata.profile||{};
        const next:NerdoraGameProfile={userId:String(p.userId||user.uid),username:String(p.username||""),publicName:String(p.publicName||user.displayName||user.email?.split("@")[0]||"Jogador Nerdora"),photoUrl:absoluteUrl(p.photoUrl||user.photoURL||""),featuredAchievement:typeof p.featuredAchievement==="string"?p.featuredAchievement:null};
        profileRef.current=next;setProfile(next);
        if(saveRes.ok){revision.current=Number(sdata.revision||0);cloudSave.current=sdata.save||null}
        setStatus(saveRes.ok&&sdata.save?"Perfil Nerdora e save em nuvem carregados.":"Perfil Nerdora conectado.");
        window.setTimeout(sendContext,100);
      }catch(error){if(active)setStatus(error instanceof Error?error.message:"Não foi possível preparar o jogo.");}
    });
    return()=>{active=false;unsubscribe()};
  },[sendContext]);

  useEffect(()=>{
    const onMessage=(event:MessageEvent)=>{
      if(event.origin!==GAME_ORIGIN||event.source!==iframeRef.current?.contentWindow||!event.data||typeof event.data!=="object"||event.data.protocol!==PROTOCOL)return;
      const {type,detail}=event.data;
      if(type==="NERDORA_CHIBI_READY"){sendContext();if(detail?.achievements)syncAchievements(detail.achievements);return}
      if(type==="NERDORA_CHIBI_CONTEXT_ACK"){if(detail?.achievements)syncAchievements(detail.achievements);setStatus(detail?.importedCloud?"Save Nerdora restaurado no jogo.":"Jogo conectado ao seu perfil Nerdora.");return}
      if(type==="NERDORA_CHIBI_ACHIEVEMENTS"){syncAchievements(detail?.achievements);return}
      if(type==="NERDORA_CHIBI_SAVE"){queueSave(detail?.save);return}
    };
    window.addEventListener("message",onMessage);return()=>window.removeEventListener("message",onMessage);
  },[arenaRequest,queueSave,sendContext,syncAchievements]);

  useEffect(()=>{const base={...(window.history.state??{}),nerdoraChibiBase:true};window.history.replaceState(base,"",window.location.href);window.history.pushState({...base,nerdoraChibiGuard:true},"",window.location.href);const h=()=>goBack();window.addEventListener("popstate",h);return()=>window.removeEventListener("popstate",h)},[goBack]);

  return <main style={{position:"fixed",inset:0,width:"100%",height:"100%",overflow:"hidden",background:"#050611",zIndex:9999}}>
    <button type="button" onClick={goBack} aria-label="Voltar ao Nerdora Games" style={{position:"fixed",zIndex:10002,left:"max(10px, env(safe-area-inset-left))",top:"max(10px, env(safe-area-inset-top))",width:42,height:42,borderRadius:14,border:"1px solid rgba(255,255,255,.18)",background:"rgba(8,2,16,.82)",color:"#fff",fontSize:22,backdropFilter:"blur(12px)",cursor:"pointer"}}>←</button>
    <div style={{position:"fixed",zIndex:10001,left:"50%",top:"max(14px, env(safe-area-inset-top))",transform:"translateX(-50%)",maxWidth:"calc(100vw - 120px)",padding:"7px 11px",border:"1px solid rgba(135,95,255,.28)",borderRadius:999,background:"rgba(8,2,16,.82)",color:"#d9cff8",fontSize:11,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",backdropFilter:"blur(12px)",pointerEvents:"none"}}>{profile?`${profile.publicName} · ${status}`:status}</div>
    <iframe ref={iframeRef} src={GAME_URL} title="Nerdora Chibi Raiders" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={sendContext} style={{display:"block",width:"100%",height:"100%",border:0,background:"#050611"}}/>
  </main>;
}
