"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {onAuthStateChanged} from "firebase/auth";
import {auth} from "../../firebase";

const QUIZ_ORIGIN = "https://quiz-nerdora-web.vercel.app";
const QUIZ_URL = QUIZ_ORIGIN + "/?embed=nerdora";

type QuizProfile = {
  userId: string;
  username: string;
  publicName: string;
  photoUrl: string;
  featuredAchievement: string | null;
};

const absoluteUrl = (value?: string) => {
  if (!value) return "";
  try { return new URL(value, window.location.origin).href; }
  catch { return ""; }
};

export default function NerdoraQuizHost() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastSync = useRef("");
  const [profile,setProfile] = useState<QuizProfile|null>(null);
  const [status,setStatus] = useState("Conectando ao seu perfil Nerdora...");

  const goBack = useCallback(() => {
    const stored = sessionStorage.getItem("nerdora:quiz-return");
    const returnTo = stored?.startsWith("/") && !stored.startsWith("//")
      ? stored
      : "/mundo-nerd?tab=games";
    sessionStorage.removeItem("nerdora:quiz-return");
    window.location.replace(returnTo);
  }, []);

  const sendContext = useCallback(() => {
    if (!profile || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      {type: "NERDORA_QUIZ_CONTEXT", profile},
      QUIZ_ORIGIN,
    );
  }, [profile]);

  const syncAchievements = useCallback(async (raw: unknown) => {
    const achievements = Array.isArray(raw)
      ? [...new Set(raw.filter((item): item is string => typeof item === "string").map((item) => item.slice(0,80)))].sort()
      : [];
    const signature = achievements.join("|");
    if (signature === lastSync.current) return;
    lastSync.current = signature;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("Sessão Nerdora indisponível.");
      const response = await fetch("/api/profile/game-achievements", {
        method: "POST",
        headers: {"Content-Type":"application/json", Authorization: `Bearer ${token}`},
        body: JSON.stringify({source:"quiz-nerdora", achievements}),
      });
      const data:any = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao sincronizar conquistas.");
      setStatus(data.added?.length ? "Conquista sincronizada com seu perfil Nerdora." : "Perfil Nerdora conectado.");
    } catch (error) {
      lastSync.current = "";
      setStatus(error instanceof Error ? error.message : "Não foi possível sincronizar as conquistas.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        sessionStorage.setItem("nerdora:returnTo", window.location.pathname + window.location.search);
        window.location.replace("/login");
        return;
      }
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/profile", {headers:{Authorization:`Bearer ${token}`}, cache:"no-store"});
        const data:any = await response.json();
        if (!response.ok) throw new Error(data.error || "Perfil indisponível.");
        const p = data.profile || {};
        const next: QuizProfile = {
          userId: String(p.userId || user.uid),
          username: String(p.username || ""),
          publicName: String(p.publicName || user.displayName || user.email?.split("@")[0] || "Jogador Nerdora"),
          photoUrl: absoluteUrl(p.photoUrl || user.photoURL || ""),
          featuredAchievement: typeof p.featuredAchievement === "string" ? p.featuredAchievement : null,
        };
        if (!active) return;
        setProfile(next);
        setStatus("Perfil Nerdora conectado.");
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Não foi possível carregar seu perfil.");
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    const base = {...(window.history.state ?? {}), nerdoraQuizBase:true};
    window.history.replaceState(base,"",window.location.href);
    window.history.pushState({...base,nerdoraQuizGuard:true},"",window.location.href);
    const handleBack = () => goBack();
    window.addEventListener("popstate",handleBack);
    return () => window.removeEventListener("popstate",handleBack);
  }, [goBack]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== QUIZ_ORIGIN || event.source !== iframeRef.current?.contentWindow || !event.data || typeof event.data !== "object") return;
      if (event.data.type === "NERDORA_QUIZ_READY") {
        sendContext();
        if (event.data.detail?.unlockedAchievements) syncAchievements(event.data.detail.unlockedAchievements);
        return;
      }
      if (event.data.type === "NERDORA_QUIZ_SYNC") {
        syncAchievements(event.data.detail?.unlockedAchievements);
      }
    };
    window.addEventListener("message",onMessage);
    return () => window.removeEventListener("message",onMessage);
  }, [sendContext,syncAchievements]);

  useEffect(() => {
    if (!profile) return;
    const timer = window.setTimeout(sendContext,180);
    return () => window.clearTimeout(timer);
  }, [profile,sendContext]);

  return <main style={{position:"fixed",inset:0,width:"100%",height:"100%",overflow:"hidden",background:"#050008",zIndex:9999}}>
    <button type="button" onClick={goBack} aria-label="Voltar ao Nerdora Games" style={{position:"fixed",zIndex:10002,left:"max(10px, env(safe-area-inset-left))",top:"max(10px, env(safe-area-inset-top))",width:42,height:42,borderRadius:14,border:"1px solid rgba(255,255,255,.18)",background:"rgba(8,2,16,.82)",color:"#fff",fontSize:22,backdropFilter:"blur(12px)",cursor:"pointer"}}>←</button>
    <div style={{position:"fixed",zIndex:10001,left:"50%",top:"max(14px, env(safe-area-inset-top))",transform:"translateX(-50%)",maxWidth:"calc(100vw - 120px)",padding:"7px 11px",border:"1px solid rgba(190,80,255,.2)",borderRadius:999,background:"rgba(8,2,16,.8)",color:"#d6c6e5",fontSize:11,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",backdropFilter:"blur(12px)",pointerEvents:"none"}}>{status}</div>
    <iframe ref={iframeRef} src={QUIZ_URL} title="Quiz Nerdora" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={sendContext} style={{display:"block",width:"100%",height:"100%",border:0,background:"#050008"}}/>
  </main>;
}
