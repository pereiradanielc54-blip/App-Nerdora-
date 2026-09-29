"use client";
import {applyCatalog} from "./catalog-model";
async function curated(items:any[],query="",includeManual=true){try{const r=await fetch("/api/catalog",{cache:"no-store"});if(!r.ok)return items;const d:any=await r.json();return applyCatalog(items,d.entries||[],query,includeManual);}catch{return items;}}
import { useEffect, useMemo, useState, useRef } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import {
  Bell,
  AtSign,
  Camera,
  CircleDollarSign,
  Copy,
  Check,
  ChevronLeft,
  Compass,
  ExternalLink,
  Eye,
  Heart,
  Home,
  Gamepad2,
  Image as ImageIcon,
  Clock3,
  ListChecks,
  LogIn,
  MessageCircle,
  PenLine,
  Palette,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  Store,
  Trophy,
  Tv,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { MISSIONS, PROFILE_FRAMES, PROFILE_THEMES } from "./profile-catalog";
import { QUIZ_ACHIEVEMENTS } from "./quiz-achievements";
import { CHIBI_RAIDERS_ACHIEVEMENTS } from "./chibi-raiders-achievements";
import {calculateAge} from "./profile-personal";
import {IBGE_BASE,IBGE_STATES,type IbgeCity} from "./ibge-locations";
import {SocialFeed, SocialAvatar, PeopleSearch, ConnectionDialog, ProfileActions, Messages, LibraryExtras, socialFetch} from "./social-ui";
import {enablePush,disablePush,pushSupported} from "./push-client";
type View = "home" | "explore" | "discover" | "create" | "list" | "world" | "search" | "profile" | "edit-profile" | "public-profile" | "messages" | "post" | "detail";
type AuthPhase = "checking" | "authenticated" | "anonymous";
type AuthMode = "login" | "register" | "reset" | "terms" | "privacy";
const AUTH_PATHS:Record<AuthMode,string>={login:"/login",register:"/criar-conta",reset:"/recuperar-senha",terms:"/termos",privacy:"/privacidade"};
const authModeForPath=(path:string):AuthMode=>Object.entries(AUTH_PATHS).find(([,value])=>value===path)?.[0] as AuthMode||"login";
type ListKey = "planned" | "watching" | "completed";
type UserLists = Record<ListKey, string[]>;
type ProfileData = {
  username: string;
  publicName: string;
  listsPublic: boolean;
  bio: string;
  photoUrl: string;
  coverUrl: string;
  achievements: string[];
  featuredAchievement: string | null;
  ownedFrames: string[];
  equippedFrame: string;
  equippedTheme: string;
  coins: number;
  claimedMissions: string[];
  userId: string;
  birthDate: string;
  gender: string;
  pronouns: string;
  stateIbgeId: number | null;
  stateUf: string;
  stateName: string;
  cityIbgeId: number | null;
  cityName: string;
  showAge: boolean;
  showCity: boolean;
  nearbyEnabled: boolean;
};
type StreamingLink = { site: string; url: string };
type Part = {
  id: number;
  title: string;
  year?: number;
  format?: string;
  cover?: string;
  relation?: string;
  episodes?: number;
};
type Work = {
  id?: number;
  source?: "anilist" | "jikan" | "kitsu" | "nerdora";
  catalogKey?: string; managed?: boolean;
  externalId?: string;
  title: string;
  meta: string;
  score: string;
  tags: string[];
  themes?: string[];
  summary: string;
  cover?: string;
  banner?: string;
  trailer?: string;
  year?: number;
  status?: string;
  format?: string;
  episodes?: number;
  parts?: Part[];
  translated?: boolean;
  summarySource?: string;
  streaming?: StreamingLink[];
};
type SocialPost = { id:number; kind:"post"|"status"; content:string; animeTitle?:string; animeCover?:string; mediaUrl?:string; mediaType?:string; createdAt:string; expiresAt?:string; publicName:string; username:string; photoUrl?:string };
const works: Work[] = [
  {
    title: "Crônicas do Outro Mundo",
    meta: "3 temporadas • 1 filme",
    score: "8,7",
    tags: ["Isekai", "Fantasia", "Aventura"],
    summary:
      "Um viajante desperta em um reino suspenso e descobre que seu destino pode mudar as leis daquele mundo.",
  },
  {
    title: "Reino das Sombras",
    meta: "2 temporadas • Em andamento",
    score: "8,5",
    tags: ["Ação", "Fantasia sombria"],
    summary:
      "Um estrategista transforma criaturas rejeitadas em aliados para enfrentar um império corrupto.",
  },
  {
    title: "Portais Infinitos",
    meta: "1 temporada • 24 episódios",
    score: "8,2",
    tags: ["Aventura", "Magia"],
    summary:
      "Portais esquecidos conectam mundos, mas cada travessia cobra uma lembrança.",
  },
  {
    title: "A Torre dos Sonhos",
    meta: "2 temporadas • Concluído",
    score: "8,0",
    tags: ["Mistério", "Fantasia"],
    summary:
      "Para alcançar o último andar, cada aventureiro precisa enfrentar o sonho que mais teme perder.",
  },
  {
    title: "Lâminas do Amanhecer",
    meta: "Filme + série",
    score: "7,9",
    tags: ["Ação", "Samurai"],
    summary:
      "Duas espadas rivais protegem uma cidade onde o sol deixou de nascer.",
  },
  {
    title: "Céus de Asteria",
    meta: "1 temporada • 12 episódios",
    score: "7,8",
    tags: ["Romance", "Fantasia"],
    summary:
      "Dois pilotos de ilhas flutuantes descobrem uma rota que não aparece em nenhum mapa.",
  },
];
const emptyProfile: ProfileData = {
  username: "",
  publicName: "",
  listsPublic: false,
  bio: "",
  photoUrl: "",
  coverUrl: "",
  achievements: [],
  featuredAchievement: null,
  ownedFrames: ["inicio", "sakura", "oceano", "folha", "brasa"],
  equippedFrame: "inicio",
  equippedTheme: "inicio-theme",
  coins: 0,
  claimedMissions: [],
  userId: "",
  birthDate: "",
  gender: "",
  pronouns: "",
  stateIbgeId: null,
  stateUf: "",
  stateName: "",
  cityIbgeId: null,
  cityName: "",
  showAge: false,
  showCity: false,
  nearbyEnabled: false,
};
const achievementDefinitions = [
  { id: "primeira-jornada", icon: "🌟", name: "Primeira Jornada", description: "Concluiu o primeiro anime." },
  { id: "ser-de-outro-mundo", icon: "🌀", name: "Ser de Outro Mundo", description: "Concluiu um anime isekai." },
  { id: "caminhao-kun", icon: "🚚", name: "Caminhão-kun", description: "Concluiu 5 animes isekai." },
  { id: "maratonista", icon: "⚡", name: "Maratonista", description: "Concluiu 10 animes." },
  { id: "explorador", icon: "🗺️", name: "Explorador de Mundos", description: "Adicionou 10 obras às suas listas." },
  { id: "lenda-otaku", icon: "👑", name: "Lenda Otaku", description: "Concluiu 50 animes." },
  ...QUIZ_ACHIEVEMENTS,
] as const;
const frameSpriteStyle = (frame: (typeof PROFILE_FRAMES)[number]) => ({
  "--frame-a": frame.colors[0],
  "--frame-b": frame.colors[1],
  "--frame-image": `url('/frames/frame-${String(frame.spriteIndex).padStart(2, "0")}.png')`,
  "--photo-x": `${frame.photo.x}%`,
  "--photo-y": `${frame.photo.y}%`,
  "--photo-size": `${frame.photo.size}%`,
} as React.CSSProperties);
const themeStyle = (themeId?: string) => {
  const theme = PROFILE_THEMES.find((item) => item.id === themeId) || PROFILE_THEMES[0];
  return { "--theme-a": theme.colors[0], "--theme-b": theme.colors[1] } as React.CSSProperties;
};
const parts = [
  ["1", "1ª temporada", "2023", "12 episódios", "Essencial"],
  ["2", "Filme: A Jornada Perdida", "2024", "1h 48min", "Essencial"],
  ["3", "2ª temporada", "2024", "12 episódios", "Essencial"],
  ["4", "Especial: Depois da Guerra", "2025", "24min", "Opcional"],
  ["5", "3ª temporada", "2025", "Em lançamento", "Essencial"],
];
const API = "https://graphql.anilist.co";
const strip = (value: string = "") =>
  value
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const titleOf = (m: any) =>
  m.title?.english || m.title?.romaji || m.title?.native || "Sem título";
const genresPt: Record<string, string> = {
  Action: "Ação",
  Adventure: "Aventura",
  Comedy: "Comédia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasia",
  Horror: "Terror",
  "Mahou Shoujo": "Garota mágica",
  Mecha: "Mecha",
  Music: "Música",
  Mystery: "Mistério",
  Psychological: "Psicológico",
  Romance: "Romance",
  "Sci-Fi": "Ficção científica",
  "Slice of Life": "Cotidiano",
  Sports: "Esportes",
  Supernatural: "Sobrenatural",
  Thriller: "Suspense",
};
const statusPt: Record<string, string> = {
  FINISHED: "Concluído",
  RELEASING: "Em lançamento",
  NOT_YET_RELEASED: "Ainda não lançado",
  CANCELLED: "Cancelado",
  HIATUS: "Em pausa",
};
const formatPt: Record<string, string> = {
  TV: "Série de TV",
  TV_SHORT: "Série curta",
  MOVIE: "Filme",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Vídeo musical",
};
const directWorkRelations = new Set([
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "SIDE_STORY",
]);
const chainWorkRelations = new Set(["PREQUEL", "SEQUEL", "PARENT"]);
const validStreamingUrl = (url?: string) => {
  try {
    return !!url && new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};
const toWork = (m: any): Work => ({
  id: m.id,
  source: "anilist",
  title: titleOf(m),
  meta:
    [
      m.seasonYear,
      m.episodes ? m.episodes + " episódios" : null,
      statusPt[m.status],
    ]
      .filter(Boolean)
      .join(" • ") || "Informações em atualização",
  score: m.averageScore
    ? (m.averageScore / 10).toFixed(1).replace(".", ",")
    : "—",
  tags: (m.genres || []).map((g: string) => genresPt[g] || g),
  themes: (m.tags || []).filter((tag: any) => (tag.rank || 0) >= 40).map((tag: any) => tag.name),
  summary: strip(m.description) || "Sinopse ainda não disponível.",
  cover: m.coverImage?.extraLarge || m.coverImage?.large,
  banner: m.bannerImage,
  trailer: m.trailer?.site === "youtube" ? m.trailer.id : undefined,
  year: m.seasonYear,
  status: statusPt[m.status] || m.status,
  format: formatPt[m.format] || m.format,
  episodes: m.episodes,
  parts: m.relations?.edges
    ?.filter(
      (e: any) =>
        e.node?.type === "ANIME" && directWorkRelations.has(e.relationType),
    )
    .map((e: any) => ({
      id: e.node.id,
      title: titleOf(e.node),
      year: e.node.seasonYear,
      format: formatPt[e.node.format] || e.node.format,
      cover: e.node.coverImage?.large,
      relation: e.relationType,
      episodes: e.node.episodes,
    })),
  streaming: (m.externalLinks || [])
    .filter(
      (link: any) => link.type === "STREAMING" && validStreamingUrl(link.url),
    )
    .map((link: any) => ({ site: link.site, url: link.url })),
});
const toJikan = (m: any): Work => ({
  source: "jikan",
  externalId: String(m.mal_id),
  title: m.title_english || m.title || "Sem título",
  meta: [m.year, m.episodes ? m.episodes + " episódios" : null, m.status]
    .filter(Boolean)
    .join(" • "),
  score: m.score ? String(m.score).replace(".", ",") : "—",
  tags: (m.genres || []).map((g: any) => genresPt[g.name] || g.name),
  summary: strip(m.synopsis) || "Sinopse ainda não disponível.",
  cover: m.images?.webp?.large_image_url || m.images?.jpg?.large_image_url,
  trailer: m.trailer?.youtube_id,
  year: m.year,
  status: m.status,
  format: m.type,
  episodes: m.episodes,
  streaming: (m.streaming || [])
    .filter((link: any) => validStreamingUrl(link.url))
    .map((link: any) => ({ site: link.name, url: link.url })),
});
const toKitsu = (m: any): Work => {
  const a = m.attributes || {};
  return {
    source: "kitsu",
    externalId: String(m.id),
    title: a.titles?.en || a.canonicalTitle || a.titles?.en_jp || "Sem título",
    meta: [
      a.startDate?.slice(0, 4),
      a.episodeCount ? a.episodeCount + " episódios" : null,
      a.status,
    ]
      .filter(Boolean)
      .join(" • "),
    score: a.averageRating
      ? (Number(a.averageRating) / 10).toFixed(1).replace(".", ",")
      : "—",
    tags: [],
    summary:
      strip(a.synopsis || a.description) || "Sinopse ainda não disponível.",
    cover: a.posterImage?.large || a.posterImage?.original,
    banner: a.coverImage?.large || a.coverImage?.original,
    trailer: a.youtubeVideoId,
    year: Number(a.startDate?.slice(0, 4)) || undefined,
    status: a.status,
    format: a.subtype,
    episodes: a.episodeCount,
  };
};
const franchiseKey = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(the )?final season\b/g, "")
    .replace(/\b\d+(st|nd|rd|th) season\b/g, "")
    .replace(/\b(season|temporada|part|cour)\s*(\d+|[ivx]+)\b/g, "")
    .replace(/[.:_-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
const mergeWorks = (...groups: Work[][]) => {
  const map = new Map<string, Work>();
  groups.flat().forEach((work) => {
    const key = franchiseKey(work.title);
    const existing = map.get(key);
    if (
      !existing ||
      (work.source === "anilist" && existing.source !== "anilist")
    )
      map.set(key, work);
  });
  return [...map.values()];
};
const looksLikeContinuation = (work: Work) =>
  /\b(season|temporada|part|cour)\s*(\d+|[ivx]+)\b|\b\d+(st|nd|rd|th)\s+season\b|\b(segunda|terceira|quarta)\s+temporada\b/i.test(
    work.title,
  );

async function firstWorkOfFranchise(work: Work): Promise<Work> {
  if (work.source !== "anilist" || !work.id) return work;
  let current = work;
  const seen = new Set<number>([work.id]);
  for (let depth = 0; depth < 8; depth++) {
    const previous = (current.parts || [])
      .filter(
        (part) =>
          ["PREQUEL", "PARENT"].includes(part.relation || "") &&
          !seen.has(part.id),
      )
      .sort((a, b) => (a.year || 9999) - (b.year || 9999))[0];
    if (!previous) return current;
    seen.add(previous.id);
    try {
      const data = await aniList(
        `query($id:Int){ Media(id:$id,type:ANIME){ ${MEDIA_FIELDS} } }`,
        { id: previous.id },
      );
      current = toWork(data.Media);
    } catch {
      return current;
    }
  }
  return current;
}

async function collapseRecommendations(items: Work[]) {
  const resolved = await Promise.all(items.map(firstWorkOfFranchise));
  return mergeWorks(
    resolved.filter(
      (work) => work.source === "anilist" || !looksLikeContinuation(work),
    ),
  );
}

const workKey = (work: Work) =>
  work.catalogKey || `${work.source || "local"}:${work.id || work.externalId || franchiseKey(work.title)}`;
const workReference=(work:Work)=>{const key=workKey(work),separator=key.indexOf(":"),fallbackSource=separator>0?key.slice(0,separator):"anilist",fallbackId=separator>0?key.slice(separator+1):key;return {source:["anilist","jikan","kitsu","nerdora"].includes(work.source||"")?work.source!:fallbackSource,id:String(work.id||work.externalId||fallbackId)};};
async function jikanSearch(query = "") {
  const url = query
    ? `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&sfw=true&limit=20&order_by=popularity`
    : "https://api.jikan.moe/v4/top/anime?filter=airing&sfw=true&limit=12";
  const r = await fetch(url);
  if (!r.ok) return [];
  const j: any = await r.json();
  return (j.data || []).map(toJikan);
}
async function kitsuSearch(query = "") {
  const url = new URL("https://kitsu.io/api/edge/anime");
  if (query) url.searchParams.set("filter[text]", query);
  else url.searchParams.set("sort", "-userCount");
  url.searchParams.set("page[limit]", "12");
  const r = await fetch(url, {
    headers: { Accept: "application/vnd.api+json" },
  });
  if (!r.ok) return [];
  const j: any = await r.json();
  return (j.data || []).map(toKitsu);
}
async function aniList(query: string, variables: any = {}) {
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!r.ok) throw Error("Não foi possível acessar o catálogo");
  const j: any = await r.json();
  if (j.errors) throw Error(j.errors[0]?.message || "Erro no catálogo");
  return j.data;
}
const MEDIA_FIELDS = `id title { romaji english native } description averageScore genres tags { name rank } episodes status format seasonYear bannerImage coverImage { extraLarge large } trailer { id site thumbnail } externalLinks { site url type } relations { edges { relationType node { id type title { romaji english native } seasonYear format episodes coverImage { large } } } }`;
const visitorId = () => {
  let id = localStorage.getItem("guia-visitor-id");
  if (!id) {
    id = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
    localStorage.setItem("guia-visitor-id", id);
  }
  return id;
};
const track = (eventType: string, data: Record<string, unknown> = {}) =>
  fetch("/api/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, visitorId: visitorId(), ...data }),
    keepalive: true,
  }).catch(() => {});
const splitForTranslation = (text: string) => {
  const chunks: string[] = [];
  let rest = text;
  while (rest.length) {
    let end = Math.min(430, rest.length);
    if (end < rest.length) {
      const sentence = Math.max(
        rest.lastIndexOf(". ", end),
        rest.lastIndexOf("! ", end),
        rest.lastIndexOf("? ", end),
      );
      if (sentence > 180) end = sentence + 1;
    }
    chunks.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trim();
  }
  return chunks;
};
const translateSummary = async (work: Work) => {
  if(work.managed)return work;
  if (!work.summary || work.summary === "Sinopse ainda não disponível.")
    return work;
  try {
    // Versionado para invalidar textos antigos que podiam vir de uma página homônima da Wikipédia.
    const cacheKey = `guia-translation-v2-${work.source || "local"}-${work.id || work.externalId || franchiseKey(work.title)}-${work.summary.length}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) return { ...work, summary: cached, translated: true };
    // Traduz apenas a sinopse do registro exato aberto pelo usuário; não procura textos pelo título.
    const translated: string[] = [];
    for (const chunk of splitForTranslation(work.summary)) {
      const url = new URL("https://api.mymemory.translated.net/get");
      url.searchParams.set("q", chunk);
      url.searchParams.set("langpair", "en|pt-BR");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) throw new Error("Tradução indisponível");
      const data: any = await response.json();
      if (!data.responseData?.translatedText) throw new Error("Tradução vazia");
      translated.push(data.responseData.translatedText);
    }
    const summary = translated.join(" ");
    const lengthRatio = summary.length / work.summary.length;
    const invalidResponse =
      /QUERY LENGTH LIMIT|MYMEMORY WARNING|PLEASE SELECT TWO DISTINCT LANGUAGES/i.test(
        summary,
      );
    if (
      !summary.trim() ||
      lengthRatio < 0.45 ||
      lengthRatio > 2.4 ||
      invalidResponse
    )
      throw new Error("Tradução não passou na validação");
    localStorage.setItem(cacheKey, summary);
    return { ...work, summary, translated: true, summarySource: work.source };
  } catch {
    return work;
  }
};
async function expandFranchise(root: Work) {
  if (root.source !== "anilist" || !root.id) return root;
  const seen = new Set<number>([root.id]);
  const collected = new Map<number, Part>();
  let queue = (root.parts || [])
    .filter((p) => chainWorkRelations.has(p.relation || ""))
    .map((p) => p.id);
  (root.parts || []).forEach((p) => {
    seen.add(p.id);
    collected.set(p.id, p);
  });
  for (
    let depth = 0;
    depth < 2 && queue.length && collected.size < 30;
    depth++
  ) {
    const batch = queue.slice(0, 14);
    queue = [];
    const pages = await Promise.allSettled(
      batch.map((id) =>
        aniList(
          `query($id:Int){ Media(id:$id,type:ANIME){ ${MEDIA_FIELDS} } }`,
          { id },
        ),
      ),
    );
    pages.forEach((result) => {
      if (result.status !== "fulfilled" || !result.value?.Media) return;
      const work = toWork(result.value.Media);
      collected.set(work.id!, {
        id: work.id!,
        title: work.title,
        year: work.year,
        format: work.format,
        cover: work.cover,
        relation: "PARTE_DA_OBRA",
        episodes: work.episodes,
      });
      (work.parts || [])
        .filter((part) => chainWorkRelations.has(part.relation || ""))
        .forEach((part) => {
          if (!seen.has(part.id) && collected.size < 30) {
            seen.add(part.id);
            collected.set(part.id, part);
            queue.push(part.id);
          }
        });
    });
  }
  return {
    ...root,
    parts: [...collected.values()].filter((p) => p.id !== root.id),
  };
}
export default function App() {
  const [view, setView] = useState<View>("home"),
    [previous, setPrevious] = useState<View>("home"),
    [selected, setSelected] = useState(works[0]);
  const currentViewRef=useRef<View>("home"),historyNavigationRef=useRef(false);
  const [query, setQuery] = useState(""),
    [lists, setLists] = useState<UserLists>({
      planned: [],
      watching: [],
      completed: [],
    }),
    [account, setAccount] = useState<FirebaseUser | null>(null),
    [profile, setProfile] = useState<ProfileData>(emptyProfile),
    [publicProfile, setPublicProfile] = useState<any>(null),
    [cloudReady, setCloudReady] = useState(false),
    [localReady, setLocalReady] = useState(false),
    [login, setLogin] = useState(false),
    [authPhase,setAuthPhase]=useState<AuthPhase>("checking");
  const logged = !!account;
  const [tab, setTab] = useState("overview"),
    [toast, setToast] = useState("");
  const [catalog, setCatalog] = useState<Work[]>([]),
    [liveResults, setLiveResults] = useState<Work[]>([]),
    [searching, setSearching] = useState(false),
    [catalogError, setCatalogError] = useState("");
  const [socialRefresh, setSocialRefresh] = useState(0);
  const [pushPrompt,setPushPrompt]=useState(false),[pushMessage,setPushMessage]=useState("");
  const [createAnime,setCreateAnime]=useState<Work|null>(null);
  useEffect(()=>{if(view!=="create")setCreateAnime(null);},[view]);
  const [socialCounts,setSocialCounts]=useState({followers:0,following:0,friends:0});
  const [connectionPanel,setConnectionPanel]=useState<null|{username?:string;name:string;mode:"followers"|"following"|"friends"}>(null);
  const [postId,setPostId]=useState(0),[messageUser,setMessageUser]=useState("");
  const [unreadMessages,setUnreadMessages]=useState(0);
  useEffect(()=>{currentViewRef.current=view;},[view]);
  useEffect(()=>{
    if(authPhase!=="authenticated")return;
    const routeFor=(next:View)=>{
      if(next==="home")return "/feed";
      if(next==="explore")return "/explorar";
      if(next==="list")return "/listas";
      if(next==="world")return "/mundo-nerd";
      if(next==="search")return "/buscar";
      if(next==="profile")return "/perfil";
      if(next==="edit-profile")return "/perfil/editar";
      if(next==="messages")return messageUser?`/mensagens/${encodeURIComponent(messageUser)}`:"/mensagens";
      if(next==="post")return postId?`/publicacao/${postId}`:"/feed";
      return location.pathname+location.search;
    };
    if(historyNavigationRef.current){historyNavigationRef.current=false;return;}
    if(history.state?.nerdoraView===view)return;
    if(view==="home"&&!history.state?.nerdoraView&&location.pathname!=="/"&&location.pathname!=="/feed")return;
    if(view==="home")history.replaceState({...history.state,nerdoraView:"home"},"",routeFor("home"));
    else {
      if(view==="profile"&&history.state?.nerdoraView!=="home")history.replaceState({...history.state,nerdoraView:"home"},"","/feed");
      history.pushState({nerdoraView:view},"",routeFor(view));
    }
  },[view,authPhase,messageUser,postId]);
  useEffect(()=>{
    if(authPhase!=="authenticated")return;
    if(!history.state?.nerdoraView)history.replaceState({...history.state,nerdoraView:"home"},"",location.pathname==="/"?"/feed":location.href);
    const back=(event:PopStateEvent)=>{
      if(document.body.classList.contains("video-viewer-open")||document.querySelector(".trailer-overlay"))return;
      const current=currentViewRef.current;
      if(current==="home"){
        if(event.state?.nerdoraView)history.back();
        return;
      }
      const next=event.state?.nerdoraView as View|undefined;
      if(next===current)return;
      historyNavigationRef.current=true;
      setView(next||"home");
      if(!next||next==="home")history.replaceState({nerdoraView:"home"},"","/feed");
    };
    window.addEventListener("popstate",back);
    return()=>window.removeEventListener("popstate",back);
  },[authPhase]);
  const startMessage=(username:string)=>{if(!logged){setLogin(true);return;}setMessageUser(username);setView("messages");};
  const [notifications,setNotifications]=useState<any[]>([]),[unreadNotifications,setUnreadNotifications]=useState(0),[showNotifications,setShowNotifications]=useState(false);
  const [notificationFilter,setNotificationFilter]=useState<"all"|"unread">("all");
  useEffect(()=>{if(!account)return;let active=true;const load=async()=>{try{const token=await account.getIdToken();const response=await fetch("/api/notifications",{headers:{Authorization:`Bearer ${token}`}});const data:any=await response.json();if(active&&response.ok){setNotifications(data.notifications||[]);setUnreadNotifications(data.unread||0);}}catch{}};load();const timer=setInterval(load,30000);return()=>{active=false;clearInterval(timer);};},[account]);
  useEffect(()=>{if(!account){setUnreadMessages(0);return;}let active=true;const load=()=>socialFetch("/api/messages").then(data=>{if(active)setUnreadMessages((data.conversations||[]).reduce((sum:number,item:any)=>sum+Number(item.unread||0),0));}).catch(()=>{});load();const timer=setInterval(load,15000);return()=>{active=false;clearInterval(timer);};},[account]);
  const openNotifications=()=>{if(!logged){setLogin(true);return;}setShowNotifications(v=>!v);};
  const readNotification=async(item:any)=>{try{await socialFetch("/api/notifications",{id:item.id});setNotifications(items=>items.map(n=>n.id===item.id?{...n,read:true}:n));if(!item.read)setUnreadNotifications(n=>Math.max(0,n-1));}catch{}if(["post","status","like","comment","mention","repost"].includes(item.type)){setPostId(Number(item.referenceId));setView("post");}else if(item.type==="message")startMessage(item.actorUsername);else if(item.actorUsername)openPublicProfile(item.actorUsername);setShowNotifications(false);};
  useEffect(() => {
    track("app_open");
    setLocalReady(true);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);
  useEffect(()=>{const receive=(event:MessageEvent)=>{if(event.data?.type!=="NERDORA_PUSH")return;window.dispatchEvent(new CustomEvent("nerdora:push",{detail:event.data.payload}));setSocialRefresh(value=>value+1);};navigator.serviceWorker?.addEventListener("message",receive);return()=>navigator.serviceWorker?.removeEventListener("message",receive);},[]);
  useEffect(()=>{if(account&&pushSupported()&&Notification.permission==="default"&&!localStorage.getItem("nerdora:push-prompt-dismissed")){const timer=setTimeout(()=>setPushPrompt(true),1800);return()=>clearTimeout(timer);}},[account]);
  useEffect(() => {
    let active=true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if(!active)return;
      setAccount(user);
      setCloudReady(false);
      setProfile(emptyProfile);setLists({planned:[],watching:[],completed:[]});
      if (!user) {setProfile(emptyProfile);setLists({planned:[],watching:[],completed:[]});setNotifications([]);setUnreadNotifications(0);setAuthPhase("anonymous");return;}
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data: any = await response.json();
        if(response.status===401)throw Object.assign(new Error("invalid-session"),{invalidSession:true});
        if (!response.ok)
          throw new Error(data.error || "Falha ao carregar o perfil");
        if(!active)return;
        if (data.exists && data.lists) {
          setLists(data.lists);
        } else {
          const saved = { planned: [], watching: [], completed: [] };
          setLists(saved);
          await fetch("/api/profile", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(saved),
          });
        }
        setProfile({ ...emptyProfile, ...(data.profile || {}), photoUrl: data.profile?.photoUrl || user.photoURL || "" });
        socialFetch("/api/settings").then(d=>{document.documentElement.dataset.reduceMotion=d.settings.reduce_motion?"true":"false";}).catch(()=>{});
        setCloudReady(true);
        setLogin(false);
        setAuthPhase("authenticated");
      } catch(error:any) {
        const invalid=error?.invalidSession||String(error?.code||"").includes("user-token")||String(error?.code||"").includes("user-disabled");
        if(invalid){localStorage.removeItem(`nerdora-profile-${user.uid}`);localStorage.removeItem("nerdora-profile");try{await signOut(auth);}catch{}if(active){setAccount(null);setAuthPhase("anonymous");}return;}
        if(active){setCloudReady(true);setAuthPhase("authenticated");setToast("Não foi possível sincronizar a conta agora.");}
      }
    });
    return ()=>{active=false;unsubscribe();};
  }, []);
  useEffect(()=>{const username=new URLSearchParams(location.search).get("perfil");if(account&&username)socialFetch(`/api/public-profile?username=${encodeURIComponent(username)}`).then(d=>setPublicProfile(d.profile)).catch(()=>{});},[account]);
  useEffect(()=>{if(!account){setSocialCounts({followers:0,following:0,friends:0});return;}socialFetch("/api/social?mode=counts").then(d=>setSocialCounts(d.counts||{followers:0,following:0,friends:0})).catch(()=>{});},[account,socialRefresh]);
  useEffect(() => {
    if (authPhase!=="authenticated"||!localReady||!account||!cloudReady) return;
    localStorage.setItem(
      `nerdora-profile-${account.uid}`,
      JSON.stringify({ lists }),
    );
    const timer = setTimeout(async () => {
      const token = await account.getIdToken();
      fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...lists, profile }),
      }).then(async r=>{const d:any=await r.json();if(!r.ok)throw new Error(d.error||"Não foi possível salvar o perfil.");if(d.profile?.achievements)setProfile(current=>JSON.stringify(current.achievements)===JSON.stringify(d.profile.achievements)?current:{...current,achievements:d.profile.achievements});}).catch(e=>setToast(e.message||"Falha ao salvar. Verifique sua conexão."));
    }, 700);
    return () => clearTimeout(timer);
  }, [account, cloudReady, lists, profile, localReady,authPhase]);
  useEffect(() => {
    const handleTrailer = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest(
        "a[href*='youtube.com/watch']",
      ) as HTMLAnchorElement | null;
      if (!anchor) return;
      event.preventDefault();
      const id = new URL(anchor.href).searchParams.get("v");
      if (!id) return;
      track("trailer_play", {
        animeId: selected.id,
        animeTitle: selected.title,
      });
      const overlay = document.createElement("div");
      overlay.className = "trailer-overlay";
      overlay.innerHTML = `<div class="trailer-player"><button aria-label="Fechar trailer">×</button><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" title="Trailer oficial" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noreferrer">Abrir no YouTube</a></div>`;
      const trailerHistoryId=`trailer:${id}:${Date.now()}`;
      const remove=()=>{overlay.remove();window.removeEventListener("popstate",onBack);};
      const onBack=()=>{if(history.state?.nerdoraTrailer!==trailerHistoryId)remove();};
      const close = () => history.state?.nerdoraTrailer===trailerHistoryId?history.back():remove();
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
      });
      overlay.querySelector("button")?.addEventListener("click", close);
      document.body.appendChild(overlay);
      history.pushState({...history.state,nerdoraTrailer:trailerHistoryId},"");
      window.addEventListener("popstate",onBack);
    };
    document.addEventListener("click", handleTrailer);
    return () => document.removeEventListener("click", handleTrailer);
  }, []);
  useEffect(() => {
    if(authPhase!=="authenticated")return;
    Promise.allSettled([
      aniList(
        `query { Page(page:1,perPage:20){ media(type:ANIME,sort:TRENDING_DESC,isAdult:false){ ${MEDIA_FIELDS} } } }`,
      ).then((d) => d.Page.media.map(toWork)),
      jikanSearch(),
      kitsuSearch(),
    ]).then(async (results) => {
      const lists = results.map((result) =>
        result.status === "fulfilled" ? result.value : [],
      );
      const merged = await curated(await collapseRecommendations(mergeWorks(...lists)));
      setCatalog(merged);
      setLiveResults(merged);
      if (!merged.length)
        setCatalogError("Catálogo online temporariamente indisponível.");
    });
  }, [authPhase]);
  useEffect(() => {
    if(authPhase!=="authenticated")return;
    if (query.trim().length < 2) {
      setLiveResults(catalog);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(
      () =>
        Promise.allSettled([
          aniList(
            `query($search:String){ Page(page:1,perPage:25){ media(type:ANIME,search:$search,isAdult:false,sort:POPULARITY_DESC){ ${MEDIA_FIELDS} } } }`,
            { search: query.trim() },
          ).then((d) => d.Page.media.map(toWork)),
          jikanSearch(query.trim()),
          kitsuSearch(query.trim()),
        ])
          .then(async (found) => {
            const merged = await curated(mergeWorks(
              ...found.map((result) =>
                result.status === "fulfilled" ? result.value : [],
              ),
            ),query.trim());
            setLiveResults(merged);
            setCatalogError(merged.length ? "" : "Nenhum anime encontrado.");
            track("search", { searchTerm: query.trim() });
          })
          .catch(() => setCatalogError("Não foi possível concluir a pesquisa."))
          .finally(() => setSearching(false)),
      450,
    );
    return () => clearTimeout(timer);
  }, [query, catalog, authPhase]);
  useEffect(() => {
    if(authPhase!=="authenticated")return;
    const c = (document as any).modelContext;
    if (!c?.registerTool) return;
    const a = new AbortController();
    c.registerTool(
      {
        name: "save_anime_to_my_list",
        title: "Salvar anime",
        description: "Salva uma obra do catálogo na lista pessoal.",
        inputSchema: {
          type: "object",
          properties: { title: { type: "string" } },
          required: ["title"],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false },
        execute: ({ title }: { title: string }) => {
          setLists((current) => ({
            ...current,
            planned: [...new Set([...current.planned, title])],
          }));
          return { title, status: "salvo" };
        },
      },
      { signal: a.signal },
    );
    return () => a.abort();
  }, [authPhase]);
  const results = useMemo(() => liveResults, [liveResults]);
  const recommended = useMemo(
    () => catalog.filter((w) => !lists.completed.includes(w.title)),
    [catalog, lists.completed],
  );
  const achievementProgress = useMemo(() => {
    const knownWorks = [...catalog, ...liveResults, selected];
    const isekaiTitles = new Set(
      knownWorks
        .filter((work) => [...work.tags, ...(work.themes || [])].some((tag) => /isekai|outro mundo/i.test(tag)))
        .map((work) => work.title),
    );
    const isekaiCompleted = lists.completed.filter((title) => isekaiTitles.has(title)).length;
    const total = lists.planned.length + lists.watching.length + lists.completed.length;
    return {
      "primeira-jornada": Math.min(lists.completed.length, 1),
      "ser-de-outro-mundo": Math.min(isekaiCompleted, 1),
      "caminhao-kun": Math.min(isekaiCompleted, 5),
      maratonista: Math.min(lists.completed.length, 10),
      explorador: Math.min(total, 10),
      "lenda-otaku": Math.min(lists.completed.length, 50),
    } as Record<string, number>;
  }, [catalog, liveResults, lists, selected]);
  useEffect(()=>{if(!account||!cloudReady||!lists.completed.length)return;let active=true;const timer=setTimeout(()=>{socialFetch("/api/profile/achievements",{}).then(d=>{if(active&&d.achievements)setProfile(p=>JSON.stringify(p.achievements)===JSON.stringify(d.achievements)?p:{...p,achievements:d.achievements});}).catch(()=>{});},2200);return()=>{active=false;clearTimeout(timer);};},[account,cloudReady,JSON.stringify(lists.completed)]);
  const uploadProfileImage = async (file: File, kind: "photo" | "cover") => {
    if (!account) throw new Error("Entre na sua conta para continuar.");
    const form = new FormData();
    form.append("photo", file);
    form.append("kind", kind);
    const token = await account.getIdToken();
    const response = await fetch("/api/profile/photo", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    const data: any = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível salvar a foto.");
    setProfile((current) => ({ ...current, [kind === "cover" ? "coverUrl" : "photoUrl"]: data.url }));
    setToast(kind === "cover" ? "Capa do perfil atualizada" : "Foto do perfil atualizada");
    setTimeout(() => setToast(""), 1700);
    return data.url as string;
  };
  const saveProfileNow=async(next:ProfileData)=>{
    if(!account)throw new Error("Entre na sua conta para continuar.");
    const token=await account.getIdToken();
    const response=await fetch("/api/profile",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({...lists,profile:next})});
    const data:any=await response.json();if(!response.ok)throw new Error(data.error||"Não foi possível salvar o perfil.");
    const saved={...next,...(data.profile||{})};setProfile(saved);return saved;
  };
  const openPublicProfile = async (username: string) => {
    setPublicProfile(null);
    setView("public-profile");
    history.replaceState({}, "", `/perfil/${encodeURIComponent(username)}`);
    try {
      const response = await fetch(`/api/public-profile?username=${encodeURIComponent(username)}`,{headers:account?{Authorization:`Bearer ${await account.getIdToken()}`}:{}});
      const data: any = await response.json();
      setPublicProfile(data.profile || { error: data.error });
    } catch { setPublicProfile({ error: "Perfil indisponível." }); }
  };
  const setListStatus = (title: string, status: ListKey | null) => {
    if (!logged) {
      setLogin(true);
      return;
    }
    setLists((current) => ({
      planned:
        status === "planned"
          ? [...new Set([...current.planned, title])]
          : current.planned.filter((x) => x !== title),
      watching:
        status === "watching"
          ? [...new Set([...current.watching, title])]
          : current.watching.filter((x) => x !== title),
      completed:
        status === "completed"
          ? [...new Set([...current.completed, title])]
          : current.completed.filter((x) => x !== title),
    }));
    track(
      status === "completed" ? "watched" : status ? "list_add" : "list_remove",
      { animeTitle: title },
    );
    setToast(
      status === "completed"
        ? "Marcado como já assistido"
        : status === "watching"
          ? "Movido para Assistindo"
          : status === "planned"
            ? "Adicionado a Quero assistir"
            : "Removido das listas",
    );
    setTimeout(() => setToast(""), 1700);
  };
  const openRequest=useRef(0);
  const open = async (w: Work) => {
    const request=++openRequest.current;
    const select=(item:Work)=>{if(request===openRequest.current)setSelected(item);};
    track("anime_view", { animeId: w.id, animeTitle: w.title });
    setPrevious(view === "detail" ? "home" : view);
    select(w);

    setTab("overview");
    setView("detail");
    scrollTo(0, 0);
    const edited=await curated([w],"",false);
    if(request!==openRequest.current)return;
    if(!edited.length){setView("home");setToast("Esta obra foi retirada do catálogo.");return;}
    w=edited[0];select(w);
    if(w.managed)return;
    translateSummary(w).then(select);
    if (w.source === "anilist" && w.id)
      try {
        const d = await aniList(
          `query($id:Int){ Media(id:$id,type:ANIME){ ${MEDIA_FIELDS} } }`,
          { id: w.id },
        );
        const full = await expandFranchise(toWork(d.Media));
        select(full);
        select(await translateSummary(full));
      } catch {}
    else if (w.source === "jikan" && w.externalId)
      try {
        const r = await fetch(
          `https://api.jikan.moe/v4/anime/${w.externalId}/full`,
        );
        const j: any = await r.json();
        const full = toJikan(j.data);
        select(full);
        select(await translateSummary(full));
      } catch {}
  };
  const openSocialAnime=async(p:any)=>{
    try{let w:Work|undefined=catalog.find(w=>p.animeId&&p.animeSource?workKey(w)===`${p.animeSource}:${p.animeId}`:w.title===p.animeTitle);
      if(p.animeSource==="nerdora"){const own=await curated([]);w=own.find((w:Work)=>workKey(w)===`nerdora:${p.animeId}`);}
      if(p.animeId&&p.animeSource==="jikan"){const d=await fetch(`https://api.jikan.moe/v4/anime/${encodeURIComponent(p.animeId)}/full`).then(r=>r.json() as Promise<any>);if(d.data)w=toJikan(d.data);}
      else if(p.animeId&&p.animeSource==="kitsu"){const d=await fetch(`https://kitsu.io/api/edge/anime/${encodeURIComponent(p.animeId)}`).then(r=>r.json() as Promise<any>);if(d.data)w=toKitsu(d.data);}
      else if(p.animeId&&p.animeSource==="anilist"){const d=await aniList(`query($id:Int){Media(id:$id,type:ANIME){${MEDIA_FIELDS}}}`,{id:Number(p.animeId)});if(d.Media)w=toWork(d.Media);}
      if(w){open(w);return;}setQuery(p.animeTitle||"");setView("explore");
    }catch{setQuery(p.animeTitle||"");setView("explore");setToast("Não foi possível abrir a obra agora. Tente pela pesquisa.");}
  };
  const toggle = (title: string) => {
    if (!logged) {
      setLogin(true);
      return;
    }
    const removing = lists.planned.includes(title);
    setListStatus(title, removing ? null : "planned");
  };
  useEffect(()=>{
    if(authPhase==="checking")return;
    const path=location.pathname.replace(/\/+$/,"/").replace(/\/$/,"")||"/";
    const publicAuthPath=Object.values(AUTH_PATHS).includes(path);
    if(authPhase==="anonymous"){
      if(!publicAuthPath&&path!=="/")sessionStorage.setItem("nerdora:returnTo",location.pathname+location.search);
      if(!publicAuthPath)history.replaceState({},"",AUTH_PATHS.login);
      setLogin(false);
      return;
    }
    if(publicAuthPath||path==="/"){
      const returnTo=sessionStorage.getItem("nerdora:returnTo");if(returnTo){sessionStorage.removeItem("nerdora:returnTo");history.replaceState({},"",returnTo);location.reload();return;}
      history.replaceState({},"","/feed");setView("home");return;
    }
    if(path==="/feed")setView("home");
    else if(path==="/explorar")setView("explore");
    else if(path==="/listas")setView("list");
    else if(path==="/mundo-nerd")setView("world");
    else if(path==="/buscar")setView("search");
    else if(path==="/mensagens")setView("messages");
    else if(path.startsWith("/mensagens/")){setMessageUser(decodeURIComponent(path.slice("/mensagens/".length)));setView("messages");}
    else if(path==="/notificacoes"){setView("home");setShowNotifications(true);}
    else if(path==="/perfil")setView("profile");
    else if(path.startsWith("/perfil/")){
      const username=decodeURIComponent(path.slice("/perfil/".length));
      setPublicProfile(null);setView("public-profile");
      (async()=>{try{const token=await account?.getIdToken();const response=await fetch(`/api/public-profile?username=${encodeURIComponent(username)}`,{headers:token?{Authorization:`Bearer ${token}`}:{}});const data:any=await response.json();setPublicProfile(data.profile||{error:data.error});}catch{setPublicProfile({error:"Perfil indisponível."});}})();
    }
    else if(path.startsWith("/publicacao/")){setPostId(Number(path.slice("/publicacao/".length)));setView("post");}
    const linkedPost=Number(new URLSearchParams(location.search).get("post"));
    if(linkedPost){setPostId(linkedPost);setView("post");}
  },[authPhase,account]);
  if(authPhase==="checking")return <SplashScreen/>;
  if(authPhase==="anonymous")return <Login required initialMode={authModeForPath(location.pathname)} close={()=>{}}/>;
  return (
    <main className="app-ready">
      <header>
        <button className="brand" onClick={() => setView("home")}>
          <img className="brand-logo" src="/app-icon.png" alt="" />
          <b>Nerdora</b>
        </button>
        <label className="search">
          <Search />
          <input
            placeholder="Busque animes, filmes, séries ou usuários..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setView("explore");
            }}
          />
        </label>
        <div className="top"><button className="message-button" aria-label="Mensagens" onClick={()=>startMessage("")}><MessageCircle/>{unreadMessages>0&&<b>{unreadMessages>99?"99+":unreadMessages}</b>}</button>
          <button className="notification-button" onClick={openNotifications} aria-label="Notificações">
            <Bell />
            {unreadNotifications>0&&<b>{unreadNotifications>99?"99+":unreadNotifications}</b>}
          </button>
          <button
            onClick={() => (logged ? setView("profile") : setLogin(true))}
          >
            {profile.photoUrl ? <img className="top-avatar" src={profile.photoUrl} alt="" /> : <UserRound />}
            {account
              ? (profile.publicName || account.displayName || account.email || "Perfil").split(" ")[0]
              : "Entrar"}
          </button>
        </div>
      </header>
      {showNotifications&&<aside className="notification-panel"><header><div><b>Notificações</b><small>Novidades da sua conta</small></div><button onClick={()=>setShowNotifications(false)}><X/></button></header><nav><button className={notificationFilter==="all"?"active":""} onClick={()=>setNotificationFilter("all")}>Todas</button><button className={notificationFilter==="unread"?"active":""} onClick={()=>setNotificationFilter("unread")}>Não lidas</button></nav>{notifications.some(item=>notificationFilter==="all"||!item.read)?<div>{notifications.filter(item=>notificationFilter==="all"||!item.read).map((item)=><button key={item.id} className={item.read?"":"unread"} onClick={()=>readNotification(item)}>{item.photoUrl?<img src={item.photoUrl} alt=""/>:<i><Bell/></i>}<span><b>{item.title}</b><small>{item.message}</small><time>{new Date(String(item.createdAt).replace(" ","T")+"Z").toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})}</time><em>{item.read?"":"Nova"}</em></span></button>)}</div>:<section><Bell/><p>Nenhuma notificação por enquanto.</p></section>}</aside>}
      {pushPrompt&&<aside className="push-explainer" role="dialog" aria-label="Ativar notificações"><Bell/><div><b>Ative as notificações do Nerdora</b><p>Receba mensagens, comentários e novas interações mesmo quando não estiver usando o app.</p>{pushMessage&&<small>{pushMessage}</small>}</div><button onClick={async()=>{setPushMessage("");try{await enablePush();setPushPrompt(false);setToast("Notificações externas ativadas");setTimeout(()=>setToast(""),1800);}catch(error){setPushMessage(error instanceof Error?error.message:"Não foi possível ativar.");}}}>Ativar notificações</button><button className="muted" onClick={()=>{localStorage.setItem("nerdora:push-prompt-dismissed","1");setPushPrompt(false);}}>Agora não</button></aside>}
      <div className="layout">
        <aside>
          <Nav view={view} set={setView} />
          <div className="ai">
            <Sparkles />
            <b>Descubra seus gostos</b>
            <small>Explore estilos de anime</small>
            <button onClick={() => setView("discover")}>
              Ensinar meus gostos
            </button>
          </div>
        </aside>
        <section className={`content ${view === "home" ? "home-content" : ""} ${view === "messages" ? "messages-content" : ""}`}>
          {view === "home" && (
            <HomeView
              open={open}
              saved={lists.planned}
              toggle={toggle}
              items={recommended}
              catalog={catalog}
              lists={lists}
              profile={profile}
              name={
                profile.publicName || account?.displayName || account?.email?.split("@")[0] || "Otaku"
              }
              photo={profile.photoUrl}
              logged={logged}
              enter={() => setLogin(true)}
              findPeople={() => setView("search")}
              createPost={() => logged ? setView("create") : setLogin(true)}
              refreshKey={socialRefresh}
              openProfile={openPublicProfile} openAnime={openSocialAnime}
            />
          )}
          {view === "explore" && (
            <Explore
              query={query}
              setQuery={setQuery}
              results={results}
              open={open}
              searching={searching}
              error={catalogError}
            />
          )}
          {view === "discover" && <Discover open={open} />}
          {view === "create" && <CreatePost logged={logged} enter={() => setLogin(true)} catalog={catalog} initialAnime={createAnime} onPublished={() => { setSocialRefresh((value) => value + 1);setCreateAnime(null);setView("home"); }} />}
          {view === "list" && (
            <MyList
              logged={logged}
              lists={lists}
              open={open}
              enter={() => setLogin(true)}
              items={catalog}
            />
          )}
          {view === "search" && <PeopleSearch enter={() => setLogin(true)} openProfile={openPublicProfile} onChanged={()=>setSocialRefresh(v=>v+1)} />}
          {view === "world" && <NerdWorld />}
          {view === "messages" && logged && <Messages initialUsername={messageUser} openProfile={openPublicProfile} openAnime={openSocialAnime} catalog={catalog} onUnread={setUnreadMessages}/>}
          {view === "post" && <><button className="back" onClick={()=>{history.replaceState({},"",location.pathname);setView("home");}}>Voltar ao feed</button><SocialFeed onlyPost={postId} openProfile={openPublicProfile} openAnime={openSocialAnime} enter={()=>setLogin(true)}/></>}
          {view === "profile" && (
            <Profile
              logged={logged}
              count={
                lists.planned.length +
                lists.watching.length +
                lists.completed.length
              }
              enter={() => setLogin(true)}
              name={
                profile.publicName || account?.displayName || account?.email?.split("@")[0] || "Otaku"
              }
              email={account?.email || ""}
              completed={lists.completed.length}
              profile={profile}
              socialCounts={socialCounts}
              openConnections={(mode)=>setConnectionPanel({name:profile.publicName||account?.displayName||"Seu perfil",mode})}
              openProfile={openPublicProfile}
              openAnime={openSocialAnime}
              refreshKey={socialRefresh}
              edit={()=>setView("edit-profile")}
              logout={async () => {
                setAuthPhase("checking");
                try{if(localStorage.getItem("nerdora:push-enabled"))await disablePush().catch(()=>{});await signOut(auth);}finally{
                  setLists({ planned: [], watching: [], completed: [] });
                  setProfile(emptyProfile);
                  history.replaceState({},"",AUTH_PATHS.login);
                  setAuthPhase("anonymous");
                }
              }}
            />
          )}
          {view === "edit-profile" && logged && <EditProfile profile={profile} name={profile.publicName||account?.displayName||"Otaku"} email={account?.email||""} count={lists.planned.length+lists.watching.length+lists.completed.length} completed={lists.completed.length} progress={achievementProgress} lists={lists} uploadImage={uploadProfileImage} saveProfile={saveProfileNow} refreshProfile={(changes)=>setProfile(current=>({...current,...changes}))} cancel={()=>setView("profile")} saved={()=>{setToast("Perfil atualizado com sucesso.");setTimeout(()=>setToast(""),2200);setView("profile");}}/>}
          {view === "public-profile" && <PublicProfile data={publicProfile} openProfile={openPublicProfile} openAnime={openSocialAnime} enter={()=>setLogin(true)} messageUser={startMessage} refresh={()=>openPublicProfile(publicProfile.username)} onSocialChanged={()=>setSocialRefresh(v=>v+1)} openConnections={(mode)=>setConnectionPanel({username:publicProfile.username,name:publicProfile.name,mode})} back={() => { history.replaceState({}, "", location.pathname); setView("home"); }} />}
          {view === "detail" && (
            <Detail
              work={selected}
              tab={tab}
              setTab={setTab}
              status={
                lists.completed.includes(selected.title)
                  ? "completed"
                  : lists.watching.includes(selected.title)
                    ? "watching"
                    : lists.planned.includes(selected.title)
                      ? "planned"
                      : null
              }
              setStatus={(status) => setListStatus(selected.title, status)}
              createRelated={(anime)=>{setCreateAnime(anime);setView("create");}}
              openProfile={openPublicProfile}
              openAnime={openSocialAnime}
              enter={()=>setLogin(true)}
              refreshKey={socialRefresh}
              back={() => setView(previous)}
            />
          )}
        </section>
      </div>
      <nav className="bottom">
        <Nav view={view} set={setView} />
      </nav>
      {login && <Login close={() => setLogin(false)} />}
      {connectionPanel&&<ConnectionDialog username={connectionPanel.username} name={connectionPanel.name} initialMode={connectionPanel.mode} onClose={()=>setConnectionPanel(null)} openProfile={openPublicProfile} onChanged={()=>setSocialRefresh(v=>v+1)}/>}
      {account && cloudReady && !profile.username && (
        <IdentitySetup account={account} onSaved={(identity) => setProfile((current) => ({ ...current, ...identity }))} />
      )}
      {toast && (
        <div className="toast">
          <Check />
          {toast}
        </div>
      )}
    </main>
  );
}
function Nav({ view, set }: { view: View; set: (v: View) => void }) {
  return (
    <div className="nav">
      {(
        [
          ["home", "Início", Home],
          ["explore", "Explorar", Search],
          ["list", "Listas", ListChecks],
          ["create", "Criar", Plus],
          ["world", "Mundo Nerd", Gamepad2],
          ["search", "Buscar", Search],
          ["profile", "Perfil", UserRound],
        ] as const
      ).map(([v, l, I]) => (
        <button
          key={v}
          className={`${view === v ? "active" : ""} ${v === "create" ? "nav-create" : ""}`}
          onClick={() => set(v)}
        >
          <I />
          <span>{l}</span>
        </button>
      ))}
    </div>
  );
}
function NerdWorld(){
 const [tab,setTab]=useState<"games"|"explore">(()=>typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("tab")==="explore"?"explore":"games");
 const openQuiz=()=>{const returnTo="/mundo-nerd?tab=games";sessionStorage.setItem("nerdora:quiz-return",returnTo);history.replaceState({...history.state,nerdoraView:"world"},"",returnTo);window.location.assign("/mundo-nerd/quiz");};
 const openChibi=()=>{const returnTo="/mundo-nerd?tab=games";sessionStorage.setItem("nerdora:chibi-return",returnTo);history.replaceState({...history.state,nerdoraView:"world"},"",returnTo);window.location.assign("/mundo-nerd/chibi-raiders");};
 const openUniverse=()=>{const returnTo="/mundo-nerd?tab=explore";sessionStorage.setItem("nerdora:universe-return",returnTo);history.replaceState({...history.state,nerdoraView:"world"},"",returnTo);window.location.assign("/mundo-nerd/universe");};
 return <section className="nerd-world"><header><small>ECOSSISTEMA NERDORA</small><h1>Mundo Nerd</h1><p>Jogos, experiências interativas e conhecimento em um só lugar.</p></header><div className="nerd-world-tabs" role="tablist" aria-label="Áreas do Mundo Nerd"><button role="tab" aria-selected={tab==="games"} className={tab==="games"?"active":""} onClick={()=>setTab("games")}><Gamepad2/><span><b>Nerdora Games</b><small>Jogos e desafios da comunidade</small></span></button><button role="tab" aria-selected={tab==="explore"} className={tab==="explore"?"active":""} onClick={()=>setTab("explore")}><Compass/><span><b>Nerdora Explore</b><small>Ciência, história e descobertas</small></span></button></div>{tab==="games"?<div className="nerd-world-panel"><div><Gamepad2/><span><small>NERDORA GAMES</small><h2>Seu portal de jogos</h2><p>Os jogos do ecossistema Nerdora ficarão reunidos aqui, mantendo sua conta, conquistas e comunidade conectadas.</p></span></div><div className="nerd-world-grid"><button className="nerd-world-universe-card" type="button" onClick={openQuiz}><img src="https://quiz-nerdora-web.vercel.app/icon.png" alt="Ícone do Quiz Nerdora"/><span><b>Quiz Nerdora</b><p>Desafios otakus, níveis, combos, rankings e conquistas conectadas ao seu perfil.</p><em>Jogar Quiz Nerdora</em></span></button><button className="nerd-world-universe-card" type="button" onClick={openChibi}><img src="https://raw.githack.com/pereiradanielc54-blip/Nerdora-player/chibi-raiders-live/icon.svg" alt="Ícone do Nerdora Chibi Raiders"/><span><b>Nerdora Chibi Raiders</b><p>RPG de heróis com Angels, formação, Arena, Torre, Boss e progressão conectada ao seu perfil Nerdora.</p><em>Jogar Chibi Raiders</em></span></button><article><b>Crônicas de Nerdora</b><p>Aventuras de RPG guiadas pelo Mestre Máquina.</p><em>Em desenvolvimento</em></article><article><b>Bingo Nerdora</b><p>Partidas temáticas para jogar com a comunidade.</p><em>Em breve</em></article></div></div>:<div className="nerd-world-panel"><div><Compass/><span><small>NERDORA EXPLORE</small><h2>Descubra além dos animes</h2><p>Experiências educativas e interativas sobre o universo, a Terra e outros temas da cultura nerd.</p></span></div><div className="nerd-world-grid"><button className="nerd-world-universe-card" type="button" onClick={openUniverse}><img src="/nerdora-universe-logo.png" alt="Logo do Nerdora Universe"/><span><b>Nerdora Universe</b><p>Explore planetas, luas, estrelas, exoplanetas e o universo em 3D.</p><em>Entrar no Nerdora Universe</em></span></button><article><b>Nerdora Terra</b><p>Viaje pela história do planeta e descubra suas transformações.</p><em>Experiência em expansão</em></article><article><b>Próximas descobertas</b><p>Novas áreas de ciência, tecnologia e história serão adicionadas aqui.</p><em>Em breve</em></article></div></div>}</section>;
}
function HomeView({open,items,catalog,lists,profile,name,photo,enter,findPeople,createPost,refreshKey,openProfile,openAnime}: {open:(w:Work)=>void;saved:string[];toggle:(s:string)=>void;items:Work[];catalog:Work[];lists:UserLists;profile:ProfileData;name:string;photo:string;logged:boolean;enter:()=>void;findPeople:()=>void;createPost:()=>void;refreshKey:number;openProfile:(s:string)=>void;openAnime:(p:any)=>void}){
 const listTotal=lists.planned.length+lists.watching.length+lists.completed.length;
 return <div className="home-network">
  <div className="home-primary">
   <section className="home-welcome"><small>SUA COMUNIDADE NERD</small><h1>Bem-vindo de volta, {name}</h1><p>Descubra obras, acompanhe amigos e compartilhe o que você está assistindo.</p><div><span><ListChecks/><b>{listTotal}</b><small>na lista</small></span><span><Check/><b>{lists.completed.length}</b><small>concluídos</small></span><span><CircleDollarSign/><b>{profile.coins||0}</b><small>Otaku Coins</small></span></div></section>
   <section className="quick-composer"><button className="quick-prompt" onClick={createPost}>{photo?<img src={photo} alt="Sua foto de perfil"/>:<i>{name.charAt(0)}</i>}<span>O que você está assistindo hoje?</span></button><div><button onClick={createPost}><ImageIcon/> Foto</button><button onClick={createPost}><Play/> Anime</button><button onClick={createPost}><Eye/> Spoiler</button></div></section>
   <ContinueWatching titles={lists.watching} catalog={catalog} open={open}/>
   <section className="home-feed"><SocialFeed openProfile={openProfile} openAnime={openAnime} enter={enter} refreshKey={refreshKey}/></section>
  </div>
  <HomeRightRail items={items} findPeople={findPeople} createPost={createPost} openProfile={openProfile} openAnime={openAnime}/>
 </div>;
}
function ContinueWatching({titles,catalog,open}:{titles:string[];catalog:Work[];open:(work:Work)=>void}){
 const [progress,setProgress]=useState<any[]>([]);
 useEffect(()=>{socialFetch("/api/library").then(data=>setProgress(data.items||[])).catch(()=>{});},[titles.join("|")]);
 const works=titles.map(title=>catalog.find(work=>work.title===title)).filter(Boolean).slice(0,3) as Work[];
 if(!works.length)return null;
 return <section className="continue-watching"><header><h2><Play/> Continuar assistindo</h2></header><div>{works.map(work=>{const watched=Number(progress.find(item=>item.title===work.title)?.episodes||0),total=Number(work.episodes||0),percent=total?Math.min(100,Math.round(watched/total*100)):0;return <button key={workKey(work)} onClick={()=>open(work)}><img src={work.cover||"/hero.webp"} alt=""/><span><b>{work.title}</b><small>{total?`Episódio ${watched} de ${total}`:`${watched} episódios assistidos`}</small><i><em style={{width:`${percent}%`}}/></i></span><strong>{percent}%</strong></button>;})}</div></section>;
}
function HomeRightRail({items,findPeople,createPost,openProfile,openAnime}:{items:Work[];findPeople:()=>void;createPost:()=>void;openProfile:(s:string)=>void;openAnime:(p:any)=>void}){
 const [people,setPeople]=useState<any[]>([]),[posts,setPosts]=useState<any[]>([]),[busy,setBusy]=useState("");
 const loadPeople=()=>socialFetch("/api/social?mode=suggested&q=").then(data=>setPeople((data.people||[]).slice(0,3))).catch(()=>setPeople([]));
 useEffect(()=>{loadPeople();socialFetch("/api/posts?feed=foryou").then(data=>setPosts(data.posts||[])).catch(()=>setPosts([]));},[]);
 const follow=async(person:any)=>{setBusy(person.userId);try{await socialFetch("/api/social",{action:person.following?"unfollow":"follow",username:person.username});setPeople(current=>current.map(item=>item.userId===person.userId?{...item,following:!person.following}:item));}finally{setBusy("");}};
 const trends=Object.values(posts.filter(post=>post.animeTitle).reduce((map:any,post:any)=>{const key=post.animeTitle;map[key]??={...post,count:0};map[key].count++;return map;},{})).sort((a:any,b:any)=>b.count-a.count).slice(0,3) as any[];
 return <aside className="home-right">
  <section><header><h2><Users/> Sugestões para você</h2><button onClick={findPeople}>Ver todos</button></header>{people.length?<div className="suggested-people">{people.map(person=><article key={person.userId}><button onClick={()=>openProfile(person.username)}><SocialAvatar person={person}/><span><b>{person.publicName}</b><small>@{person.username}</small><em>{person.location?`Também está em ${person.location}`:"Gostos em comum"}</em></span></button><button disabled={busy===person.userId} onClick={()=>follow(person)}>{person.following?"Seguindo":"Seguir"}</button></article>)}</div>:<p className="rail-empty">Novas sugestões aparecerão conforme você usa o Nerdora.</p>}</section>
  <section><header><h2><Sparkles/> Em alta na Nerdora</h2></header>{trends.length?<div className="home-trends">{trends.map((trend,index)=><button key={trend.animeTitle} onClick={()=>openAnime(trend)}><b>{index+1}</b><span><strong>#{String(trend.animeTitle).replace(/\s+/g,"")}</strong><small>{trend.count} {trend.count===1?"publicação":"publicações"}</small></span>{trend.animeCover&&<img src={trend.animeCover} alt=""/>}</button>)}</div>:<div className="home-trends">{items.slice(0,3).map((work,index)=><button key={workKey(work)} onClick={()=>openAnime({animeId:workReference(work).id,animeSource:workReference(work).source,animeTitle:work.title})}><b>{index+1}</b><span><strong>#{work.title.replace(/\s+/g,"")}</strong><small>Descubra esta obra</small></span><img src={work.cover||"/hero.webp"} alt=""/></button>)}</div>}</section>
  <section className="community-cta"><Sparkles/><h2>Encontre novos otakus</h2><p>Siga pessoas, descubra obras e participe das conversas.</p><button onClick={createPost}><Plus/> Criar publicação</button></section>
 </aside>;
}
function Shelf({
  title,
  items,
  open,
  saved,
  toggle,
}: {
  title: string;
  items: Work[];
  open: (w: Work) => void;
  saved: string[];
  toggle: (s: string) => void;
}) {
  return (
    <section className="shelf">
      <h2>{title}</h2>
      <div className="cards">
        {items.map((w, i) => (
          <article key={w.id || w.title}>
            <button className="art" onClick={() => open(w)}>
              <img
                src={w.cover || "/hero.webp"}
                alt={w.title}
                style={{ objectPosition: `${20 + i * 18}% center` }}
              />
              <span>
                <Star /> {w.score}
              </span>
            </button>
            <button className="heart" onClick={() => toggle(w.title)}>
              <Heart fill={saved.includes(w.title) ? "currentColor" : "none"} />
            </button>
            <button className="name" onClick={() => open(w)}>
              {w.title}
            </button>
            <small>{w.meta}</small>
            <p>{w.tags.slice(0, 2).join(" • ")}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
function Explore({
  query,
  setQuery,
  results,
  open,
  searching,
  error,
}: {
  query: string;
  setQuery: (s: string) => void;
  results: Work[];
  open: (w: Work) => void;
  searching: boolean;
  error: string;
}) {
  return (
    <>
      <Title
        title="Explorar"
        text="Pesquisa unificada em três grandes catálogos gratuitos."
      />
      <label className="search mobile">
        <Search />
        <input
          autoFocus
          placeholder="Ex.: Mushoku Tensei, Overlord..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        <button>Todos</button>
        <button>Isekai</button>
        <button>Fantasia</button>
        <button>Romance</button>
        <button>Ação</button>
      </div>
      {searching && (
        <div className="live-state">
          <Sparkles /> Pesquisando em todas as fontes...
        </div>
      )}
      {error && <div className="live-state error">{error}</div>}
      <div className="results">
        {results.map((w) => (
          <button
            key={(w.source || "local") + (w.id || w.externalId || w.title)}
            onClick={() => open(w)}
          >
            <img src={w.cover || "/hero.webp"} alt={w.title} />
            <div>
              <small>
                {w.tags[0] || "Anime"} •{" "}
                {w.source === "jikan"
                  ? "MyAnimeList"
                  : w.source === "kitsu"
                    ? "Kitsu"
                    : "AniList"}
              </small>
              <h3>{w.title}</h3>
              <p>{w.summary}</p>
              <b>
                <Star /> {w.score}
              </b>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
function Discover({ open }: { open: (w: Work) => void }) {
  const [mood, setMood] = useState("Protagonista poderoso");
  return (
    <>
      <Title
        title="Descobrir"
        text="Diga o que procura e encontre a obra certa."
      />
      <div className="discover">
        <Sparkles />
        <h2>O que você quer assistir hoje?</h2>
        <div className="moods">
          {[
            "Protagonista poderoso",
            "Mundo bem construído",
            "Romance emocionante",
            "Algo curto",
            "Fantasia sombria",
            "Para relaxar",
          ].map((x) => (
            <button
              className={mood === x ? "active" : ""}
              onClick={() => setMood(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        <article>
          <small>ESCOLHA DA NERDORA</small>
          <h3>
            {mood === "Romance emocionante" ? works[5].title : works[1].title}
          </h3>
          <p>Combina com “{mood.toLowerCase()}” e com suas preferências.</p>
          <button
            onClick={() =>
              open(mood === "Romance emocionante" ? works[5] : works[1])
            }
          >
            Conhecer a obra
          </button>
        </article>
      </div>
    </>
  );
}
function CreatePost({ logged, enter, catalog, initialAnime=null, onPublished }: { logged:boolean; enter:()=>void; catalog:Work[];initialAnime?:Work|null; onPublished:()=>void }) {
  const [kind,setKind]=useState<"post"|"status">("post"),[content,setContent]=useState(""),[animeQuery,setAnimeQuery]=useState(initialAnime?.title||""),[selectedAnime,setSelectedAnime]=useState<Work|null>(initialAnime),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [visibility,setVisibility]=useState("followers"),[postType,setPostType]=useState("text"),[pollOptions,setPollOptions]=useState(""),[reviewRating,setReviewRating]=useState(8);
  const [spoiler,setSpoiler]=useState(false);
  const [matches,setMatches]=useState<Work[]>([]),[media,setMedia]=useState<File|null>(null),[mediaPreview,setMediaPreview]=useState("");
  useEffect(()=>{if(animeQuery.trim().length<2||selectedAnime){setMatches([]);return;}const timer=setTimeout(()=>{Promise.allSettled([aniList(`query($search:String){Page(page:1,perPage:20){media(type:ANIME,search:$search,isAdult:false,sort:POPULARITY_DESC){${MEDIA_FIELDS}}}}`,{search:animeQuery.trim()}).then((data)=>data.Page.media.map(toWork)),jikanSearch(animeQuery.trim()),kitsuSearch(animeQuery.trim())]).then(async(found)=>setMatches((await curated(mergeWorks(...found.map((result)=>result.status==="fulfilled"?result.value:[])),animeQuery.trim())).slice(0,10)));},350);return()=>clearTimeout(timer);},[animeQuery,selectedAnime]);
  useEffect(()=>()=>{if(mediaPreview)URL.revokeObjectURL(mediaPreview);},[mediaPreview]);
  const chooseMedia=(file?:File)=>{if(!file)return;setMedia(file);setMediaPreview(URL.createObjectURL(file));setMessage("");};
  if(!logged)return <Empty icon={<PenLine/>} title="Entre para criar" text="Publique opiniões, recomende animes e compartilhe status com a comunidade." action={enter}/>;
  const publish=async(event:React.FormEvent)=>{event.preventDefault();setBusy(true);setMessage("");try{const token=await auth.currentUser?.getIdToken();const form=new FormData();form.append("kind",kind);form.append("visibility",kind==="status"?"friends":visibility);form.append("postType",postType);form.append("pollOptions",pollOptions);form.append("reviewRating",String(reviewRating));form.append("content",content);form.append("spoiler",String(spoiler));if(selectedAnime){const ref=workReference(selectedAnime);form.append("animeId",ref.id);form.append("animeSource",ref.source);form.append("animeTitle",selectedAnime.title);form.append("animeCover",selectedAnime.cover||"");}if(media)form.append("media",media);const response=await fetch("/api/posts",{method:"POST",headers:{Authorization:`Bearer ${token}`},body:form});const data:any=await response.json();if(!response.ok)throw new Error(data.error);setMessage(kind==="status"?"Status publicado por 24 horas para seus amigos.":"Publicação adicionada ao seu mural e ao feed.");setContent("");setSelectedAnime(null);setAnimeQuery("");setSpoiler(false);setMedia(null);setMediaPreview("");setTimeout(onPublished,700);}catch(error){setMessage(error instanceof Error?error.message:"Não foi possível publicar.");}finally{setBusy(false);}};
  return <><Title title="Criar" text="Compartilhe algo com a comunidade Nerdora"/><form className="create-card" onSubmit={publish}>
    <div className="create-kinds"><button type="button" className={kind==="post"?"active":""} onClick={()=>{setKind("post");setVisibility("followers");}}><PenLine/><span><b>Publicação</b><small>Vai para seu mural e para o feed de quem segue você</small></span></button><button type="button" className={kind==="status"?"active":""} onClick={()=>{setKind("status");setPostType("text");setSpoiler(false);}}><Clock3/><span><b>Status</b><small>Somente amigos · desaparece em 24 horas</small></span></button></div>
    {kind==="post"&&<label className="audience-select">Tipo de publicação<select value={postType} onChange={e=>setPostType(e.target.value)}><option value="text">Publicação</option><option value="poll">Enquete</option><option value="review">Avaliação de anime</option></select></label>}
    {kind==="post"&&postType==="poll"&&<label className="create-text">Opções da enquete<textarea value={pollOptions} onChange={e=>setPollOptions(e.target.value)} placeholder="Uma opção por linha (2 a 4 opções)" maxLength={484}/></label>}
    {kind==="post"&&postType==="review"&&<label className="audience-select">Minha nota<select value={reviewRating} onChange={e=>setReviewRating(Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}/10</option>)}</select></label>}
    <label className="create-text"><span>{kind==="status"?"Seu status":"O que você quer compartilhar?"}</span><textarea value={content} onChange={event=>setContent(event.target.value)} maxLength={1000} placeholder={kind==="status"?"Conte algo rápido para seus amigos...":"Escreva sua opinião, recomendação ou novidade..."}/><small>{content.length}/1000</small></label>
    {kind==="status"?<div className="audience-locked"><Users/><span><b>Somente amigos</b><small>Apenas pessoas que seguem você e que você também segue poderão ver.</small></span></div>:<><label className="audience-select">Quem pode ver<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="followers">Seguidores e amigos</option><option value="public">Todos</option><option value="friends">Somente amigos</option><option value="private">Somente eu</option></select></label><label className="spoiler-option"><input type="checkbox" checked={spoiler} onChange={e=>setSpoiler(e.target.checked)}/><span><b>Contém spoiler</b><small>O texto e a mídia ficam ocultos até a pessoa tocar para revelar.</small></span></label></>}
    <section className="media-picker"><div><label><ImageIcon/> Foto ou vídeo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={event=>chooseMedia(event.target.files?.[0])}/></label><label><Camera/> Tirar foto<input type="file" accept="image/*" capture="environment" onChange={event=>chooseMedia(event.target.files?.[0])}/></label><label><Camera/> Gravar vídeo<input type="file" accept="video/*" capture="environment" onChange={e=>chooseMedia(e.target.files?.[0])}/></label></div>{mediaPreview&&<article>{media?.type.startsWith("video/")?<video src={mediaPreview} controls/>:<img src={mediaPreview} alt="Prévia da publicação"/>}<button type="button" onClick={()=>{setMedia(null);setMediaPreview("");}}><X/> Remover</button></article>}<small>Imagens até 10 MB e vídeos até 40 MB.</small></section>
    <section className="anime-linker"><div><Tv/><span><b>Adicionar anime</b><small>Pesquise em todo o catálogo conectado da Nerdora</small></span></div>{selectedAnime?<article><img src={selectedAnime.cover||"/hero.webp"} alt=""/><span><b>Relacionado a: {selectedAnime.title}</b><small>{selectedAnime.tags.slice(0,2).join(" • ")}</small></span><button type="button" aria-label="Remover anime" onClick={()=>{setSelectedAnime(null);setAnimeQuery("");}}><X/></button></article>:<><label><Search/><input value={animeQuery} onChange={event=>setAnimeQuery(event.target.value)} placeholder="Pesquisar em AniList, MyAnimeList e Kitsu"/></label>{matches.length>0&&<div className="anime-options">{matches.map(work=><button type="button" key={(work.source||"")+(work.id||work.externalId||work.title)} onClick={()=>{setSelectedAnime(work);setAnimeQuery(work.title);}}><img src={work.cover||"/hero.webp"} alt=""/><span>{work.title}</span></button>)}</div>}</>}</section>
    <button className="publish-button" disabled={busy||(!content.trim()&&!media)}>{busy?"Enviando e publicando...":kind==="status"?"Publicar status para amigos":"Publicar no mural e no feed"}</button>{message&&<p className="create-message">{message}</p>}
  </form></>;
}

function MyList({
  logged,
  lists,
  open,
  enter,
  items,
}: {
  logged: boolean;
  lists: UserLists;
  open: (w: Work) => void;
  enter: () => void;
  items: Work[];
}) {
  const [active, setActive] = useState<ListKey>("planned");
  if (!logged)
    return (
      <Empty
        icon={<LogIn />}
        title="Suas listas esperam por você"
        text="Entre para organizar o que quer assistir, o que está vendo e o que já concluiu."
        action={enter}
      />
    );
  const all = [...items, ...works].filter(
    (w, i, a) => a.findIndex((x) => x.title === w.title) === i,
  );
  const labels: Record<ListKey, string> = {
    planned: "Quero assistir",
    watching: "Assistindo",
    completed: "Já assisti",
  };
  const current = lists[active].map(title=>all.find(w=>w.title===title)||({title,meta:"Salvo na sua lista",score:"—",tags:[],summary:"Pesquise esta obra para atualizar as informações."} as Work));
  return (
    <>
      <Title
        title="Minhas listas"
        text={
          lists.planned.length +
          lists.watching.length +
          lists.completed.length +
          " obras organizadas"
        }
      />
      <div className="list-tabs">
        {(Object.keys(labels) as ListKey[]).map((key) => (
          <button
            key={key}
            className={active === key ? "active" : ""}
            onClick={() => setActive(key)}
          >
            {labels[key]} <b>{lists[key].length}</b>
          </button>
        ))}
      </div>
      <LibraryExtras titles={[...lists.planned,...lists.watching,...lists.completed]} openTitle={title=>open(all.find(w=>w.title===title)||({title,meta:"",score:"—",tags:[],summary:"Informações em atualização."} as Work))}/>
      {current.length ? (
        <div className="saved">
          {current.map((w) => (
            <button key={w.title} onClick={() => open(w)}>
              <img src={w.cover || "/hero.webp"} alt={w.title} />
              <div>
                <h3>{w.title}</h3>
                <p>
                  {active === "completed"
                    ? "Obra concluída"
                    : active === "watching"
                      ? "Em andamento"
                      : "Ainda não iniciado"}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="list-empty">
          <ListChecks />
          <h3>Nenhuma obra em “{labels[active]}”</h3>
          <p>Abra um anime para adicioná-lo aqui.</p>
        </div>
      )}
    </>
  );
}
function IdentitySetup({ account, onSaved }: { account: FirebaseUser; onSaved: (identity: Partial<ProfileData>) => void }) {
  const [username,setUsername]=useState("");
  const [publicName,setPublicName]=useState(account.displayName||account.email?.split("@")[0]||"");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [availability,setAvailability]=useState("");
  useEffect(()=>{let active=true;if(username.length<3){setAvailability("");return;}const t=setTimeout(()=>socialFetch(`/api/profile/identity?username=${encodeURIComponent(username)}`).then(d=>{if(active)setAvailability(d.message);}).catch(()=>{}),350);return()=>{active=false;clearTimeout(t);};},[username]);
  const submit=async(event:React.FormEvent)=>{event.preventDefault();setBusy(true);setError("");try{const token=await account.getIdToken();const response=await fetch("/api/profile/identity",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({username,publicName})});const data:any=await response.json();if(!response.ok)throw new Error(data.error);onSaved({username:data.username,publicName:data.publicName});}catch(value){setError(value instanceof Error?value.message:"Não foi possível salvar.");}finally{setBusy(false);}};
  return <div className="modal identity-modal"><section><i><AtSign/></i><h2>Crie sua identidade</h2><p>Antes de continuar, escolha como as pessoas encontrarão você na Nerdora.</p><form onSubmit={submit}><label>Usuário<div className="username-input"><span>@</span><input value={username} onChange={(event)=>setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g,""))} placeholder="seu.usuario" minLength={3} maxLength={24} pattern="[a-z0-9._-]{3,24}" required/></div><small>Deve ser exclusivo. Letras minúsculas, números, ponto, traço e _.</small><small role="status">{availability}</small></label><label>Nome do perfil<input value={publicName} onChange={(event)=>setPublicName(event.target.value)} placeholder="Como quer ser chamado?" minLength={2} maxLength={50} required/></label><button className="enter" disabled={busy}>{busy?"Verificando...":"Criar meu perfil"}</button></form>{error&&<small className="auth-message">{error}</small>}</section></div>;
}
function FriendAvatar({ person }: { person:any }) { const frame=PROFILE_FRAMES.find((item)=>item.id===person.equippedFrame)||PROFILE_FRAMES[0]; return <div className="friend-avatar" style={frameSpriteStyle(frame)}><span className={`avatar-frame rarity-${frame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`}>{person.photoUrl?<img src={person.photoUrl} alt=""/>:<i>{(person.publicName||"O").charAt(0)}</i>}</span></div>; }
function ProfilePhotoViewer({src,name,onClose}:{src:string;name:string;onClose:()=>void}){useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==="Escape")onClose();};document.addEventListener("keydown",close);const overflow=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.removeEventListener("keydown",close);document.body.style.overflow=overflow;};},[onClose]);return <div className="profile-photo-viewer" role="dialog" aria-modal="true" aria-label={`Foto de perfil de ${name}`} onMouseDown={event=>{if(event.currentTarget===event.target)onClose();}}><section><button onClick={onClose} aria-label="Fechar foto"><X/></button><img src={src} alt={`Foto de perfil de ${name}`}/><small>{name}</small></section></div>;}
function Profile({logged,count,enter,logout,name,email,completed,profile,socialCounts,openConnections,openProfile,openAnime,refreshKey,edit}:{logged:boolean;count:number;enter:()=>void;logout:()=>void;name:string;email:string;completed:number;profile:ProfileData;socialCounts:{followers:number;following:number;friends:number};openConnections:(mode:"followers"|"following"|"friends")=>void;openProfile:(username:string)=>void;openAnime:(post:any)=>void;refreshKey:number;edit:()=>void}){
 const [photoOpen,setPhotoOpen]=useState(false);
 if(!logged)return <Empty icon={<UserRound/>} title="Entre na Nerdora" text="Seu perfil guardará listas, notas e preferências." action={enter}/>;
 const frame=PROFILE_FRAMES.find(item=>item.id===profile.equippedFrame)||PROFILE_FRAMES[0];
 const ownAge=profile.showAge?calculateAge(profile.birthDate):null;
 return <><Title title="Seu perfil" text="Sua identidade e seu espaço público na Nerdora"/><section className="profile-showcase" aria-label="Resumo do seu perfil"><div className="profile-cover themed-profile" data-theme={profile.equippedTheme} style={{...themeStyle(profile.equippedTheme),...(profile.coverUrl?{backgroundImage:`linear-gradient(0deg,color-mix(in srgb,var(--theme-a) 42%,#090d18) 0%,transparent 76%),url(${profile.coverUrl})`}:{})}}/><div className="profile profile-social themed-profile" data-theme={profile.equippedTheme} style={themeStyle(profile.equippedTheme)}><button type="button" className="profile-avatar profile-avatar-button" style={frameSpriteStyle(frame)} onClick={()=>profile.photoUrl&&setPhotoOpen(true)} disabled={!profile.photoUrl} aria-label={profile.photoUrl?"Abrir foto de perfil em tamanho maior":"Foto de perfil não cadastrada"}><span className={`avatar-frame rarity-${frame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`}>{profile.photoUrl?<img src={profile.photoUrl} alt={`Foto de ${profile.publicName||name}`}/>:<i>{(profile.publicName||name).charAt(0).toUpperCase()}</i>}</span></button><div className="profile-identity"><h2>{profile.publicName||name}</h2><span className="profile-username">@{profile.username||"usuario"}</span><p className="profile-bio-preview">{profile.bio||"Conte um pouco sobre você na sua bio."}</p>{(profile.showCity&&profile.cityName||ownAge!==null)&&<div className="profile-personal-meta">{profile.showCity&&profile.cityName&&<span>📍 {profile.cityName}, {profile.stateUf}</span>}{ownAge!==null&&<span>{ownAge} anos</span>}</div>}{profile.featuredAchievement&&<strong className="featured-badge">{achievementDefinitions.find(item=>item.id===profile.featuredAchievement)?.icon} {achievementDefinitions.find(item=>item.id===profile.featuredAchievement)?.name}</strong>}</div><div className="profile-actions own-profile-actions"><button className="primary" onClick={edit}><PenLine/> Editar perfil</button><button onClick={()=>navigator.clipboard.writeText(`${location.origin}${location.pathname}?perfil=${profile.username}`)}><Share2/> Compartilhar perfil</button>{email.toLowerCase()==="pereiradanielc54@gmail.com"&&<a href="/admin">Nerdora Admin</a>}<button onClick={logout}>Sair</button></div></div></section><div className="social-counts" aria-label="Suas conexões"><button onClick={()=>openConnections("followers")}><b>{socialCounts.followers}</b><span>Seguidores</span></button><button onClick={()=>openConnections("following")}><b>{socialCounts.following}</b><span>Seguindo</span></button><button onClick={()=>openConnections("friends")}><b>{socialCounts.friends}</b><span>Amigos</span><small>seguimento mútuo</small></button></div><div className="stats profile-stats"><span><ListChecks aria-hidden="true"/><b>{count}</b><small>Na lista</small></span><span><Check aria-hidden="true"/><b>{completed}</b><small>Concluídos</small></span><span><CircleDollarSign aria-hidden="true"/><b>{profile.coins}</b><small>Otaku Coins</small></span></div><section className="profile-wall"><div className="section-heading"><MessageCircle/><div><h2>Mural</h2><p>Suas publicações permanentes aparecem aqui.</p></div></div><SocialFeed author={profile.username} refreshKey={refreshKey} openProfile={openProfile} openAnime={openAnime} enter={enter}/></section>{photoOpen&&profile.photoUrl&&<ProfilePhotoViewer src={profile.photoUrl} name={profile.publicName||name} onClose={()=>setPhotoOpen(false)}/>}</>;
}
function EditProfile({
  profile: initialProfile,
  name,
  email,
  count,
  completed,
  progress,
  uploadImage,
  lists,
  refreshProfile: refreshAccountProfile,
  saveProfile,
  cancel,
  saved,
}: {
  profile: ProfileData;
  name: string;
  email: string;
  count: number;
  completed: number;
  progress: Record<string, number>;
  uploadImage: (file: File, kind: "photo" | "cover") => Promise<string>;
  lists: UserLists;
  refreshProfile: (changes: Partial<ProfileData>) => void;
  saveProfile: (profile:ProfileData)=>Promise<ProfileData>;
  cancel:()=>void;
  saved:()=>void;
}) {
  const [profile,setDraft]=useState(initialProfile);
  const updateProfile=(changes:Partial<ProfileData>)=>setDraft(current=>({...current,...changes}));
  const refreshProfile=(changes:Partial<ProfileData>)=>{updateProfile(changes);refreshAccountProfile(changes);};
  const [photoError, setPhotoError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [shopRarity, setShopRarity] = useState("Todas");
  const [previewTheme,setPreviewTheme]=useState<string|null>(null);
  const [economyBusy, setEconomyBusy] = useState("");
  const [usernameDraft, setUsernameDraft] = useState(profile.username);
  const [publicNameDraft, setPublicNameDraft] = useState(profile.publicName || name);
  const [identityMessage, setIdentityMessage] = useState("");
  const [photoFile,setPhotoFile]=useState<File|null>(null),[coverFile,setCoverFile]=useState<File|null>(null);
  const [photoPreview,setPhotoPreview]=useState(profile.photoUrl),[coverPreview,setCoverPreview]=useState(profile.coverUrl);
  const [privacy,setPrivacy]=useState<any>(null),[saving,setSaving]=useState(false);
  const [states,setStates]=useState(IBGE_STATES),[cities,setCities]=useState<IbgeCity[]>([]),[cityQuery,setCityQuery]=useState(""),[citiesBusy,setCitiesBusy]=useState(false),[locationMessage,setLocationMessage]=useState("");
  const age=calculateAge(profile.birthDate);
  const selectedFrame = PROFILE_FRAMES.find((frame) => frame.id === profile.equippedFrame) || PROFILE_FRAMES[0];
  useEffect(()=>{socialFetch("/api/settings").then(d=>setPrivacy(d.settings)).catch(e=>setIdentityMessage(e.message));},[]);
  useEffect(()=>{let active=true;if(usernameDraft.length<3){setIdentityMessage("");return;}const timer=setTimeout(()=>socialFetch(`/api/profile/identity?username=${encodeURIComponent(usernameDraft)}`).then(d=>{if(active)setIdentityMessage(d.message);}).catch(()=>{}),350);return()=>{active=false;clearTimeout(timer);};},[usernameDraft]);
  useEffect(()=>()=>{if(photoPreview.startsWith("blob:"))URL.revokeObjectURL(photoPreview);},[photoPreview]);
  useEffect(()=>()=>{if(coverPreview.startsWith("blob:"))URL.revokeObjectURL(coverPreview);},[coverPreview]);
  useEffect(()=>{let active=true;const key="nerdora-ibge-states-v1",stored=localStorage.getItem(key);if(stored)try{setStates(JSON.parse(stored));}catch{}fetch(`${IBGE_BASE}/estados?orderBy=nome`).then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<any[]>;}).then(items=>{const clean=items.map(item=>({id:Number(item.id),sigla:String(item.sigla),nome:String(item.nome)})).filter(item=>item.id&&/^[A-Z]{2}$/.test(item.sigla)&&item.nome).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));if(active&&clean.length===27){setStates(clean);localStorage.setItem(key,JSON.stringify(clean));}}).catch(()=>{});return()=>{active=false;};},[]);
  useEffect(()=>{if(!profile.stateUf){setCities([]);return;}let active=true;const key=`nerdora-ibge-cities-${profile.stateUf}`;const stored=localStorage.getItem(key);if(stored)try{setCities(JSON.parse(stored));}catch{}setCitiesBusy(true);setLocationMessage("");fetch(`${IBGE_BASE}/estados/${profile.stateUf}/municipios?orderBy=nome`).then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<any[]>;}).then(items=>{const clean=items.map(item=>({id:Number(item.id),nome:String(item.nome)})).filter(item=>item.id&&item.nome).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));if(active){setCities(clean);localStorage.setItem(key,JSON.stringify(clean));}}).catch(()=>{if(active)setLocationMessage(stored?"Usando a lista de cidades salva neste aparelho.":"O IBGE está indisponível. Sua localização já salva foi preservada.");}).finally(()=>{if(active)setCitiesBusy(false);});return()=>{active=false;};},[profile.stateUf]);
  const economy = async (action: "purchase" | "claim", id: string) => {
    const user = auth.currentUser;
    if (!user) return;
    setEconomyBusy(id); setPhotoError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/profile/economy", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action, id }) });
      const data: any = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível concluir.");
      refreshProfile({ coins: data.coins, ...(data.ownedFrames ? { ownedFrames: data.ownedFrames } : {}), ...(data.claimedMissions ? { claimedMissions: data.claimedMissions } : {}) });
    } catch (error) { setPhotoError(error instanceof Error ? error.message : "Não foi possível concluir."); }
    finally { setEconomyBusy(""); }
  };
  const saveAll=async()=>{const user=auth.currentUser;if(!user)return;setSaving(true);setUploading(true);setPhotoError("");setIdentityMessage("");try{
    const token=await user.getIdToken();
    const identityResponse=await fetch("/api/profile/identity",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({username:usernameDraft,publicName:publicNameDraft})});
    const identity:any=await identityResponse.json();if(!identityResponse.ok)throw new Error(identity.error||"Não foi possível salvar sua identidade.");
    let photoUrl=profile.photoUrl,coverUrl=profile.coverUrl;if(photoFile)photoUrl=await uploadImage(photoFile,"photo");if(coverFile)coverUrl=await uploadImage(coverFile,"cover");
    if(privacy)await socialFetch("/api/settings",privacy,"PUT");
    await saveProfile({...profile,username:identity.username,publicName:identity.publicName,photoUrl,coverUrl,listsPublic:privacy?.lists_visibility==="public"||(privacy?.lists_visibility==="legacy"&&profile.listsPublic)});saved();
  }catch(error){const message=error instanceof Error?error.message:"Não foi possível salvar.";setPhotoError(message);setIdentityMessage(message);}finally{setSaving(false);setUploading(false);}};
  return (
    <>
      <button className="back edit-profile-back" onClick={cancel}><ChevronLeft/> Cancelar e voltar</button><Title title="Editar perfil" text="Informações, aparência e privacidade em um só lugar" />{previewTheme&&<div className="theme-preview-banner">Prévia do tema — ainda não aplicado <button onClick={()=>setPreviewTheme(null)}>Encerrar prévia</button></div>}
      <section className="profile-showcase" aria-label="Resumo do seu perfil">
        <div className="profile-cover themed-profile" data-theme={previewTheme||profile.equippedTheme} style={{...themeStyle(previewTheme||profile.equippedTheme), ...(coverPreview ? { backgroundImage: `linear-gradient(0deg,color-mix(in srgb,var(--theme-a) 42%,#090d18) 0%,transparent 76%),url(${coverPreview})` } : {})}}>
          <label className="cover-upload"><ImageIcon /> Escolher capa<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => {const file=event.target.files?.[0];if(!file)return;setCoverFile(file);setCoverPreview(URL.createObjectURL(file));event.target.value="";}} /></label>
        </div>
        <div className="profile profile-social themed-profile" data-theme={previewTheme||profile.equippedTheme} style={themeStyle(previewTheme||profile.equippedTheme)}>
          <div className="profile-avatar" style={frameSpriteStyle(selectedFrame)}>
            <span className={`avatar-frame rarity-${selectedFrame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`}>
              {photoPreview ? <img src={photoPreview} alt={`Foto de ${profile.publicName||name}`} /> : <i>{(profile.publicName||name).charAt(0).toUpperCase()}</i>}
            </span>
            <label title="Trocar foto" aria-label="Alterar foto de perfil">
              <Camera />
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => {const file=event.target.files?.[0];if(!file)return;setPhotoFile(file);setPhotoPreview(URL.createObjectURL(file));event.target.value="";}} />
            </label>
          </div>
          <div className="profile-identity">
            <h2>{profile.publicName||name}</h2>
            <span className="profile-username">@{profile.username||"usuario"}</span>
            <p className="profile-bio-preview">{profile.bio||"Conte um pouco sobre você na sua bio."}</p>
            {profile.featuredAchievement && <strong className="featured-badge">{achievementDefinitions.find((item) => item.id === profile.featuredAchievement)?.icon}{" "}{achievementDefinitions.find((item) => item.id === profile.featuredAchievement)?.name}</strong>}
            {photoError && <small className="profile-error">{photoError}</small>}
          </div>
          <div className="profile-actions edit-preview-note"><small>Prévia da aparência antes de salvar</small></div>
        </div>
      </section>
      <section className="account-settings" id="identidade">
        <div className="section-heading"><AtSign /><div><h2>Informações básicas</h2><p>Nome público e usuário são informações diferentes.</p></div></div>
        <div className="identity-fields"><label>Nome público<input value={publicNameDraft} onChange={(event)=>{setPublicNameDraft(event.target.value);updateProfile({publicName:event.target.value});}} minLength={2} maxLength={50}/><small>Este nome aparece no seu perfil.</small></label><label>Usuário<div><span>@</span><input value={usernameDraft} onChange={(event)=>{const username=event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g,"");setUsernameDraft(username);updateProfile({username});}} minLength={3} maxLength={24}/></div><small>Único no Nerdora: letras, números, ponto, traço ou _.</small></label></div>
        {identityMessage&&<small className="identity-message" role="status">{identityMessage}</small>}
      </section>
      <section className="account-settings personal-information" id="informacoes-pessoais">
        <div className="section-heading"><UserRound/><div><h2>Informações pessoais</h2><p>Dados opcionais para personalizar seu perfil e encontrar pessoas próximas.</p></div></div>
        <div className="personal-fields">
          <label>Data de nascimento<input type="date" value={profile.birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>updateProfile({birthDate:e.target.value,showAge:e.target.value?profile.showAge:false})}/><small>{age!==null?`Idade calculada: ${age} anos`:"A idade será calculada automaticamente."}</small></label>
          <label>Gênero (opcional)<select value={profile.gender} onChange={e=>updateProfile({gender:e.target.value})}><option value="">Prefiro não informar</option><option value="Feminino">Feminino</option><option value="Masculino">Masculino</option><option value="Não binário">Não binário</option><option value="Outro">Outro</option></select></label>
          <label>Pronomes (opcional)<input value={profile.pronouns} maxLength={40} placeholder="Ex.: ele/dele" onChange={e=>updateProfile({pronouns:e.target.value})}/></label>
          <label>Estado<select value={profile.stateUf} onChange={e=>{const state=states.find(item=>item.sigla===e.target.value);updateProfile({stateIbgeId:state?.id||null,stateUf:state?.sigla||"",stateName:state?.nome||"",cityIbgeId:null,cityName:"",showCity:false,nearbyEnabled:false});setCityQuery("");}}><option value="">Selecione um estado</option>{states.map(state=><option key={state.id} value={state.sigla}>{state.nome} - {state.sigla}</option>)}</select></label>
          <div className="city-picker"><label>Pesquisar cidade<input value={cityQuery} disabled={!profile.stateUf||citiesBusy} placeholder={!profile.stateUf?"Escolha um estado primeiro":citiesBusy?"Carregando cidades...":"Pesquisar cidade..."} onChange={e=>setCityQuery(e.target.value)}/></label>{profile.cityName&&<p className="selected-city">📍 {profile.cityName}, {profile.stateUf}<button type="button" onClick={()=>updateProfile({cityIbgeId:null,cityName:"",showCity:false,nearbyEnabled:false})}>Remover</button></p>}{profile.stateUf&&!citiesBusy&&!profile.cityIbgeId&&<div className="city-options" role="listbox" aria-label="Cidades do estado">{cities.filter(city=>city.nome.toLocaleLowerCase("pt-BR").includes(cityQuery.trim().toLocaleLowerCase("pt-BR"))).slice(0,50).map(city=><button type="button" role="option" aria-selected={false} key={city.id} onClick={()=>{updateProfile({cityIbgeId:city.id,cityName:city.nome});setCityQuery("");}}>{city.nome}</button>)}</div>}{locationMessage&&<small className="location-message" role="status">{locationMessage}</small>}</div>
        </div>
        <div className="personal-privacy">
          <label><input type="checkbox" checked={profile.showAge} disabled={!profile.birthDate} onChange={e=>updateProfile({showAge:e.target.checked})}/><span><b>Mostrar minha idade</b><small>A data completa nunca será exibida publicamente.</small></span></label>
          <label><input type="checkbox" checked={profile.showCity} disabled={!profile.cityIbgeId} onChange={e=>updateProfile({showCity:e.target.checked})}/><span><b>Mostrar minha cidade</b><small>Exibe somente cidade e UF no perfil.</small></span></label>
          <label><input type="checkbox" checked={profile.nearbyEnabled} disabled={!profile.cityIbgeId} onChange={e=>updateProfile({nearbyEnabled:e.target.checked})}/><span><b>Aparecer em Pessoas próximas</b><small>Usa cidade e estado, sem endereço ou distância exata.</small></span></label>
        </div>
      </section>
      <section className="bio-editor">
        <div>
          <h2>Sua bio</h2>
          <span>{profile.bio.length}/240</span>
        </div>
        <textarea
          value={profile.bio}
          maxLength={240}
          placeholder="Conte um pouco sobre seus gostos, personagens favoritos e o que procura assistir..."
          onChange={(event) => updateProfile({ bio: event.target.value })}
        />
        <small>Emojis são permitidos. A alteração será aplicada ao tocar em Salvar alterações.</small>
      </section>
      <section className="account-settings edit-appearance-nav"><div className="section-heading"><Palette/><div><h2>Aparência do perfil</h2><p>Escolha cada parte separadamente.</p></div></div><div><button onClick={()=>document.getElementById("molduras")?.scrollIntoView({behavior:"smooth"})}>Moldura</button><button onClick={()=>document.getElementById("temas")?.scrollIntoView({behavior:"smooth"})}>Tema e efeito</button><button onClick={()=>document.getElementById("capa-edicao")?.scrollIntoView({behavior:"smooth"})}>Fundo/capa</button><button onClick={()=>document.getElementById("badges")?.scrollIntoView({behavior:"smooth"})}>Badge</button></div><span id="capa-edicao">O fundo personalizado é a capa selecionada na prévia acima. O efeito visual acompanha o tema equipado.</span></section>
      <section className="account-settings edit-privacy" id="privacidade"><div className="section-heading"><Eye/><div><h2>Privacidade e notificações</h2><p>Controle listas, mensagens e alertas em cada dispositivo.</p></div></div>{privacy?<><div className="privacy-fields"><label>Quem pode ver minhas listas<select value={privacy.lists_visibility} onChange={e=>setPrivacy({...privacy,lists_visibility:e.target.value})}><option value="public">Todos</option><option value="followers">Seguidores</option><option value="friends">Amigos</option><option value="private">Somente eu</option></select></label><label>Quem pode me mandar mensagem<select value={privacy.messages_visibility} onChange={e=>setPrivacy({...privacy,messages_visibility:e.target.value})}><option value="public">Todos</option><option value="followers">Seguidores</option><option value="friends">Amigos</option><option value="nobody">Ninguém</option></select></label><label className="privacy-switch"><input type="checkbox" checked={!!privacy.notifications_enabled} onChange={e=>setPrivacy({...privacy,notifications_enabled:e.target.checked?1:0})}/><span><b>Notificações no aplicativo</b><small>Receber novidades no sino da Nerdora.</small></span></label><label className="privacy-switch"><input type="checkbox" checked={!!privacy.push_message_preview} onChange={e=>setPrivacy({...privacy,push_message_preview:e.target.checked?1:0})}/><span><b>Mostrar conteúdo das mensagens</b><small>Exibe a prévia nas notificações do sistema.</small></span></label><label className="privacy-switch"><input type="checkbox" checked={!!privacy.reduce_motion} onChange={e=>setPrivacy({...privacy,reduce_motion:e.target.checked?1:0})}/><span><b>Reduzir efeitos visuais</b><small>Desativa movimentos e animações intensas.</small></span></label></div><div className="notification-preferences"><h3>Notificações push</h3><p>Escolha o que pode gerar alertas no computador ou celular.</p><button type="button" className={privacy.push_enabled?"push-enabled":""} onClick={async()=>{try{if(privacy.push_enabled){await disablePush();setPrivacy({...privacy,push_enabled:0});}else{await enablePush();setPrivacy({...privacy,push_enabled:1});}setIdentityMessage(privacy.push_enabled?"Notificações externas desativadas neste dispositivo.":"Notificações externas ativadas neste dispositivo.");}catch(error){setIdentityMessage(error instanceof Error?error.message:"Não foi possível alterar o push.");}}}>{privacy.push_enabled?"Desativar neste dispositivo":"Ativar neste dispositivo"}</button><div>{[["notify_messages","Mensagens"],["notify_followers","Novos seguidores"],["notify_friends","Amizades"],["notify_likes","Curtidas"],["notify_comments","Comentários e respostas"],["notify_mentions","Menções"],["notify_recommendations","Recomendações"],["notify_news","Novidades do Nerdora"]].map(([key,label])=><label className="privacy-switch" key={key}><input type="checkbox" checked={!!privacy[key]} onChange={e=>setPrivacy({...privacy,[key]:e.target.checked?1:0})}/><span><b>{label}</b></span></label>)}</div></div></>:<p>Carregando preferências...</p>}</section>
      <section className="missions">
        <div className="section-heading"><CircleDollarSign /><div><h2>Missões</h2><p>Ganhe poucas moedas cumprindo objetivos no aplicativo.</p></div></div>
        <div className="mission-list">{MISSIONS.map((mission) => {
          const eligible = mission.id === "bio" ? profile.bio.trim().length >= 10 : mission.id === "first-list" ? count >= 1 : mission.id === "first-complete" ? completed >= 1 : mission.id === "five-complete" ? completed >= 5 : lists.planned.length >= 10;
          const claimed = profile.claimedMissions.includes(mission.id);
          return <article key={mission.id}><div><b>{mission.name}</b><small>{mission.description}</small></div><strong>+{mission.reward} moedas</strong><button disabled={!eligible || claimed || !!economyBusy} onClick={() => economy("claim",mission.id)}>{claimed?"Recebida":eligible?"Resgatar":"Pendente"}</button></article>;
        })}</div>
      </section>
      <section className="frame-shop" id="molduras">
        <div className="section-heading"><Store /><div><h2>Loja de molduras</h2><p>5 comuns gratuitas e 25 colecionáveis.</p></div><strong><CircleDollarSign /> {profile.coins}</strong></div>
        <div className="rarity-tabs">{["Todas","Comum","Rara","Épica","Lendária"].map((rarity)=><button key={rarity} className={shopRarity===rarity?"active":""} onClick={()=>setShopRarity(rarity)}>{rarity}</button>)}</div>
        <div className="frame-grid">{PROFILE_FRAMES.filter((frame)=>shopRarity==="Todas"||frame.rarity===shopRarity).map((frame)=>{
          const owned=profile.ownedFrames.includes(frame.id), equipped=profile.equippedFrame===frame.id;
          return <article key={frame.id} className={`shop-${frame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`}><div className={`frame-preview rarity-${frame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`} style={frameSpriteStyle(frame)}><UserRound /></div><small>{frame.rarity}</small><h3>{frame.name}</h3><button disabled={equipped||!!economyBusy} onClick={()=>owned?updateProfile({equippedFrame:frame.id}):economy("purchase",frame.id)}>{equipped?"Equipada":owned?"Usar":frame.price===0?"Grátis":`${frame.price} moedas`}</button></article>;
        })}</div>
      </section>
      <section className="theme-shop" id="temas">
        <div className="section-heading"><Palette/><div><h2>Temas de perfil</h2><p>Cada moldura libera um tema correspondente. Você pode equipá-los separadamente.</p></div></div>
        <div className="theme-grid">{PROFILE_THEMES.map((theme)=>{const owned=!theme.frameId||profile.ownedFrames.includes(theme.frameId),equipped=profile.equippedTheme===theme.id;return <article key={theme.id} className={`theme-${theme.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`} style={{"--theme-a":theme.colors[0],"--theme-b":theme.colors[1]} as React.CSSProperties}><div className="theme-preview"><span/><i/><b>N</b></div><small>{theme.rarity}</small><h3>{theme.name}</h3><p>{theme.effect}</p><button type="button" onClick={()=>{setPreviewTheme(theme.id);window.scrollTo({top:0,behavior:"smooth"});}}>Pré-visualizar</button><button disabled={!owned||equipped} onClick={()=>{updateProfile({equippedTheme:theme.id});setPreviewTheme(null);}}>{equipped?"Em uso":owned?"Aplicar tema":"Requer a moldura"}</button></article>})}</div>
      </section>
      <section className="achievements" id="badges">
        <div className="achievement-heading">
          <Trophy />
          <div><h2>Conquistas</h2><p>Escolha uma conquista desbloqueada para destacar no perfil.</p></div>
        </div>
        <div className="achievement-grid">
          {achievementDefinitions.filter((item)=>!("source" in item && item.source==="quiz")||profile.achievements.includes(item.id)).map((item) => {
            const unlocked = profile.achievements.includes(item.id);
            const target = item.id === "caminhao-kun" ? 5 : item.id === "maratonista" || item.id === "explorador" ? 10 : item.id === "lenda-otaku" ? 50 : 1;
            const value = progress[item.id] || 0;
            return (
              <button
                key={item.id}
                className={`${unlocked ? "unlocked" : "locked"} ${profile.featuredAchievement === item.id ? "featured" : ""}`}
                disabled={!unlocked}
                onClick={() => updateProfile({ featuredAchievement: profile.featuredAchievement === item.id ? null : item.id })}
              >
                <b>{item.icon}</b>
                <span><strong>{item.name}</strong><small>{item.description}</small></span>
                <em>{unlocked ? (profile.featuredAchievement === item.id ? "Em destaque" : "Destacar") : `${value}/${target}`}</em>
              </button>
            );
          })}
        </div>
      </section>
      <div className="edit-profile-actions"><button className="save-profile" disabled={saving||uploading} onClick={saveAll}>{saving?"Salvando...":"Salvar alterações"}</button><button className="cancel-profile" disabled={saving} onClick={cancel}>Cancelar</button>{photoError&&<p role="alert">{photoError}</p>}</div>
    </>
  );
}
function PublicProfile({data,back,openProfile,openAnime,enter,messageUser,refresh,onSocialChanged,openConnections}:{data:any;back:()=>void;openProfile:(s:string)=>void;openAnime:(p:any)=>void;enter:()=>void;messageUser:(s:string)=>void;refresh:()=>void;onSocialChanged:()=>void;openConnections:(mode:"followers"|"following"|"friends")=>void}){
 const [tab,setTab]=useState("posts");
 const [photoOpen,setPhotoOpen]=useState(false);
 if(!data)return <div className="live-state">Carregando perfil...</div>;
 if(data.error)return <Empty icon={<UserRound/>} title="Perfil indisponível" text={data.error} action={back}/>;
 const frame=PROFILE_FRAMES.find(f=>f.id===data.equippedFrame)||PROFILE_FRAMES[0];
 return <><button className="back public-back" onClick={back}><ChevronLeft/> Voltar à Nerdora</button><div className="public-card themed-profile" data-theme={data.equippedTheme} style={themeStyle(data.equippedTheme)}><div className="public-cover" style={data.coverUrl?{backgroundImage:`linear-gradient(0deg,#0d1322,transparent),url(${data.coverUrl})`}:undefined}/><div className="public-main"><button type="button" className="profile-avatar public-avatar profile-avatar-button" style={frameSpriteStyle(frame)} onClick={()=>data.photoUrl&&setPhotoOpen(true)} disabled={!data.photoUrl} aria-label={data.photoUrl?"Abrir foto de perfil em tamanho maior":"Foto de perfil não cadastrada"}><span className={`avatar-frame rarity-${frame.rarity.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`}>{data.photoUrl?<img src={data.photoUrl} alt=""/>:<i>{data.name.charAt(0)}</i>}</span></button><h1>{data.name}</h1><small>@{data.username}{data.following&&data.followsYou?" · Amigos":""}</small><p>{data.bio||"Este perfil ainda não tem uma bio."}</p>{(data.location||data.age!==null)&&<div className="profile-personal-meta public-personal-meta">{data.location&&<span>📍 {data.location}</span>}{data.age!==null&&<span>{data.age} anos</span>}</div>}<div className="social-counts public-social-counts"><button onClick={()=>openConnections("followers")}><b>{data.followers||0}</b><span>Seguidores</span></button><button onClick={()=>openConnections("following")}><b>{data.followingCount||0}</b><span>Seguindo</span></button><button onClick={()=>openConnections("friends")}><b>{data.friends||0}</b><span>Amigos</span></button></div><ProfileActions data={data} refresh={refresh} messageUser={messageUser} onChanged={onSocialChanged}/><div className="feed-tabs">{[["posts","Mural"],["lists","Listas"],["favorites","Favoritos"],["reviews","Avaliações"],["badges","Conquistas"]].map(([k,l])=><button key={k} className={tab===k?"active":""} onClick={()=>setTab(k)}>{l}</button>)}</div>
 {tab==="posts"&&<SocialFeed author={data.username} openProfile={openProfile} openAnime={openAnime} enter={enter}/>}
 {tab==="lists"&&(data.listsPublic?<div className="public-lists">{[["planned","Quero assistir"],["watching","Assistindo"],["completed","Concluídos"]].map(([k,l])=><section key={k}><h3>{l} · {data.lists[k].length}</h3>{data.lists[k].map((t:string)=><button key={t} onClick={()=>openAnime({animeTitle:t})}>{t}</button>)}</section>)}</div>:<p>🔒 As listas deste perfil não estão disponíveis para você.</p>)}
 {(tab==="favorites"||tab==="reviews")&&(data.listsPublic?<div className="public-lists">{(data.library||[]).filter((i:any)=>tab==="favorites"?i.favorite:i.rating).map((i:any)=><button key={i.title} onClick={()=>openAnime({animeTitle:i.title})}>{i.title}{i.rating?` · ${i.rating}/10`:""}</button>)}{!(data.library||[]).some((i:any)=>tab==="favorites"?i.favorite:i.rating)&&<p>Nenhum item nesta aba.</p>}</div>:<p>🔒 Este conteúdo acompanha a privacidade das listas.</p>)}
 {tab==="badges"&&<div className="public-badges">{data.achievements.map((id:string)=>{const a=achievementDefinitions.find(x=>x.id===id);return a?<span key={id}>{a.icon} {a.name}</span>:null;})}{!data.achievements.length&&<p>Nenhuma conquista ainda.</p>}</div>}</div></div>{photoOpen&&data.photoUrl&&<ProfilePhotoViewer src={data.photoUrl} name={data.name} onClose={()=>setPhotoOpen(false)}/>}</>;
}
function Detail({
  work,
  tab,
  setTab,
  status,
  setStatus,
  createRelated,
  openProfile,
  openAnime,
  enter,
  refreshKey,
  back,
}: {
  work: Work;
  tab: string;
  setTab: (s: string) => void;
  status: ListKey | null;
  setStatus: (status: ListKey | null) => void;
  createRelated: (work: Work) => void;
  openProfile: (username: string) => void;
  openAnime: (post: any) => void;
  enter: () => void;
  refreshKey: number;
  back: () => void;
}) {
  const [relatedSort,setRelatedSort]=useState<"recent"|"popular">("recent");
  const [discussionStats,setDiscussionStats]=useState({posts:0,authors:0});
  const animeReference=workReference(work);
  const formatCount=(value:number)=>new Intl.NumberFormat("pt-BR").format(value);
  const related = work.parts || [];
  const seasons = related.filter(
    (p) => !["Filme", "Especial", "OVA", "ONA"].includes(p.format || ""),
  );
  const movies = related.filter((p) =>
    ["Filme", "Especial", "OVA", "ONA"].includes(p.format || ""),
  );
  useEffect(()=>{
    let active=true;
    socialFetch(`/api/posts?animeSource=${encodeURIComponent(animeReference.source)}&animeId=${encodeURIComponent(animeReference.id)}&statsOnly=1`)
      .then(data=>{if(active)setDiscussionStats(data.stats||{posts:0,authors:0});})
      .catch(()=>{});
    return()=>{active=false;};
  },[animeReference.source,animeReference.id,refreshKey]);
  const trailer = work.trailer
    ? `https://www.youtube.com/watch?v=${work.trailer}`
    : null;
  return (
    <div className="detail">
      {auth.currentUser?.email?.toLowerCase()==="pereiradanielc54@gmail.com"&&<a href={`/admin?edit=${encodeURIComponent(workKey(work))}`} target="_blank" rel="noreferrer">Editar esta obra no painel</a>}
      <button className="back" onClick={back}>
        <ChevronLeft /> Voltar
      </button>
      <div className="detailHero">
        <img
          className={work.banner ? "detail-banner" : "detail-cover"}
          src={work.banner || work.cover || "/hero.webp"}
          alt={work.title}
        />
        <i />
        <div>
          <small>OBRA E CONTEÚDOS RELACIONADOS</small>
          <h1>{work.title}</h1>
          <p>{work.tags.slice(0, 3).join(" • ")}</p>
          <span>
            <Star /> {work.score}　 {work.year || "—"}　{" "}
            {work.episodes
              ? work.episodes + " episódios"
              : work.format || "Anime"}
          </span>
          <div className="detail-community-stats">
            <button onClick={()=>setTab("related")}>👥 {formatCount(discussionStats.authors)} {discussionStats.authors===1?"pessoa falando":"pessoas falando"}</button>
            <button onClick={()=>setTab("related")}>💬 {formatCount(discussionStats.posts)} {discussionStats.posts===1?"publicação":"publicações"}</button>
          </div>
          <footer>
            <button
              onClick={() => setStatus(status === "planned" ? null : "planned")}
              className={status === "planned" ? "selected" : ""}
            >
              {status === "planned" ? <Check /> : <Heart />}
              {status === "planned" ? "Quero assistir" : "Adicionar à lista"}
            </button>
            <button
              onClick={() => setStatus("watching")}
              className={status === "watching" ? "selected" : ""}
            >
              <Play />
              {status === "watching" ? "Assistindo" : "Comecei a assistir"}
            </button>
            <button
              onClick={() => setStatus("completed")}
              className={
                status === "completed" ? "watched selected" : "watched"
              }
            >
              <Eye />
              {status === "completed" ? "Já assisti" : "Marcar como já assisti"}
            </button>
            {trailer ? (
              <a href={trailer} target="_blank" rel="noreferrer">
                <Play /> Trailer
              </a>
            ) : null}
          </footer>
        </div>
      </div>
      <WatchLinks
        links={work.streaming || []}
        animeKey={workKey(work)}
        animeTitle={work.title}
      />
      <div className="tabs">
        {[
          ["overview", "Visão geral"],
          ["seasons", "Temporadas"],
          ["movies", "Filmes e especiais"],
          ["related", "Publicações relacionadas"],
        ].map((x) => (
          <button
            className={tab === x[0] ? "active" : ""}
            onClick={() => setTab(x[0])}
            key={x[0]}
          >
            {x[1]}
          </button>
        ))}
      </div>
      {tab === "overview" && (
        <div className="overview">
          <div>
            <h2>Sinopse em português</h2>
            <p>{work.summary}</p>
            <div className="match">
              <Sparkles />
              <p>
                <b>Sinopse conferida pelo cadastro do anime</b>
                <br />A tradução usa somente o texto ligado ao identificador
                exato desta obra.
              </p>
            </div>
          </div>
          <aside>
            <h3>Informações</h3>
            <p>
              <b>Formato</b>
              {work.format || "Não informado"}
            </p>
            <p>
              <b>Episódios</b>
              {work.episodes || "Não informado"}
            </p>
            <p>
              <b>Ano</b>
              {work.year || "Não informado"}
            </p>
            <p>
              <b>Status</b>
              {work.status || "Não informado"}
            </p>
          </aside>
        </div>
      )}
      {tab === "seasons" && <RealParts data={seasons} />}
      {tab === "movies" && <RealParts data={movies} />}
      {tab === "related" && (
        <section className="related-posts">
          <div className="related-posts-head">
            <div><h2>Publicações relacionadas</h2><p>{discussionStats.authors?`${formatCount(discussionStats.authors)} ${discussionStats.authors===1?"pessoa falando":"pessoas falando"} sobre este anime`:"Seja o primeiro a falar sobre este anime."}</p></div>
            <button className="related-create" onClick={()=>createRelated(work)}><Plus/> Criar publicação</button>
          </div>
          <div className="related-sort" role="tablist" aria-label="Ordenar publicações">
            <button className={relatedSort==="recent"?"active":""} onClick={()=>setRelatedSort("recent")}>Recentes</button>
            <button className={relatedSort==="popular"?"active":""} onClick={()=>setRelatedSort("popular")}>Populares</button>
            <span>💬 {formatCount(discussionStats.posts)} {discussionStats.posts===1?"publicação":"publicações"}</span>
          </div>
          <SocialFeed anime={animeReference} sort={relatedSort} onStats={setDiscussionStats} emptyAction={()=>createRelated(work)} openProfile={openProfile} openAnime={openAnime} enter={enter} refreshKey={refreshKey}/>
        </section>
      )}
    </div>
  );
}
function WatchLinks({
  links,
  animeKey,
  animeTitle,
}: {
  links: StreamingLink[];
  animeKey: string;
  animeTitle: string;
}) {
  const [communityLinks, setCommunityLinks] = useState<StreamingLink[]>([]);
  const [suppressed,setSuppressed]=useState<string[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [platform, setPlatform] = useState("");
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    setShowForm(false);
    setMessage("");
    setCommunityLinks([]);setSuppressed([]);
    fetch(`/api/links?animeKey=${encodeURIComponent(animeKey)}`)
      .then((response) => response.json() as Promise<any>)
      .then((data) => {setCommunityLinks(Array.isArray(data.links) ? data.links : []);setSuppressed(data.suppressed||[]);})
      .catch(() => setCommunityLinks([]));
  }, [animeKey]);
  const safeLinks = [...links, ...communityLinks].filter(
    (link, index, all) =>
      validStreamingUrl(link.url) && !suppressed.includes(link.url) &&
      all.findIndex((item) => item.url === link.url) === index,
  );
  const submitLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setMessage("");
    try {
      const response = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeKey, animeTitle, platform, url }),
      });
      const data: any = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Não foi possível enviar.");
      setPlatform("");
      setUrl("");
      setShowForm(false);
      setMessage(
        data.duplicate
          ? "Este link já foi enviado anteriormente."
          : "Link enviado! Ele aparecerá após a aprovação do administrador.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o link.",
      );
    } finally {
      setSending(false);
    }
  };
  return (
    <section className="watch-links">
      <div className="watch-heading">
        <Tv />
        <div>
          <h2>Onde assistir oficialmente</h2>
          <p>Links diretos informados pelo catálogo para esta obra.</p>
        </div>
      </div>
      {safeLinks.length ? (
        <div className="watch-buttons">
          {safeLinks.map((link) => (
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              key={link.url}
            >
              <ExternalLink /> Assistir na {link.site}
            </a>
          ))}
        </div>
      ) : (
        <p className="watch-empty">
          Nenhuma plataforma oficial foi vinculada a este anime no momento.
        </p>
      )}
      <small>
        A disponibilidade pode variar conforme o país e a assinatura.
      </small>
      <button
        className="suggest-link"
        onClick={() => setShowForm((current) => !current)}
      >
        <Plus /> Adicione seu link
      </button>
      {showForm && (
        <form className="link-form" onSubmit={submitLink}>
          <label>
            Plataforma
            <input
              value={platform}
              onChange={(event) => setPlatform(event.target.value)}
              placeholder="Ex.: Crunchyroll, Netflix..."
              required
              maxLength={60}
            />
          </label>
          <label>
            Link direto
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://..."
              type="url"
              required
              maxLength={500}
            />
          </label>
          <button disabled={sending}>
            <Send /> {sending ? "Enviando..." : "Enviar para aprovação"}
          </button>
        </form>
      )}
      {message && <p className="link-message">{message}</p>}
    </section>
  );
}
function RealParts({ data }: { data: Part[] }) {
  if (!data.length)
    return (
      <div className="live-state">
        Nenhum conteúdo deste tipo foi relacionado no catálogo.
      </div>
    );
  return (
    <div className="parts">
      {data.map((x) => (
        <article key={x.id}>
          <img src={x.cover || "/hero.webp"} alt={x.title} />
          <div>
            <small>{x.relation?.replaceAll("_", " ")}</small>
            <h3>{x.title}</h3>
            <p>
              {x.year || "Ano não informado"} •{" "}
              {x.episodes ? x.episodes + " episódios" : x.format || "Anime"}
            </p>
            <button>
              <Play /> Ver informações
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
function Parts({ data }: { data: string[][] }) {
  return (
    <div className="parts">
      {data.map((x) => (
        <article key={x[1]}>
          <img src="/hero.webp" alt="" />
          <div>
            <small>{x[4]}</small>
            <h3>{x[1]}</h3>
            <p>
              {x[2]} • {x[3]}
            </p>
            <button>
              <Play /> Ver informações
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
function Title({ title, text }: { title: string; text: string }) {
  return (
    <div className="title">
      <small>GUIA DO OTAKUS</small>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action: () => void;
}) {
  return (
    <div className="empty">
      {icon}
      <h2>{title}</h2>
      <p>{text}</p>
      <button onClick={action}>Entrar</button>
    </div>
  );
}
function SplashScreen(){
  return <main className="nerdora-splash" role="status" aria-live="polite" aria-label="Verificando sua sessão">
    <div className="splash-aura" aria-hidden="true"/>
    <section className="splash-brand">
      <img src="/app-icon.png" alt="Nerdora"/>
      <h1>Nerdora</h1>
      <span className="splash-loader" aria-hidden="true"><i/><i/><i/></span>
      <small>Verificando sua sessão</small>
    </section>
  </main>;
}
function Login({ close,required=false,initialMode="login" }: { close: () => void;required?:boolean;initialMode?:AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(()=>setMode(initialMode),[initialMode]);
  const changeMode=(next:AuthMode)=>{setMode(next);setError("");if(required)history.replaceState({},"",AUTH_PATHS[next]);};
  const authMessage = (value: unknown) => {
    const code =
      typeof value === "object" && value && "code" in value
        ? String((value as { code: unknown }).code)
        : "";
    if (code.includes("email-already-in-use"))
      return "Este e-mail já possui uma conta.";
    if (code.includes("invalid-credential"))
      return "E-mail ou senha incorretos.";
    if (code.includes("weak-password"))
      return "Use uma senha com pelo menos 6 caracteres.";
    if (code.includes("invalid-email")) return "Digite um e-mail válido.";
    if (code.includes("popup-closed"))
      return "A janela do Google foi fechada antes de concluir.";
    if (code.includes("unauthorized-domain"))
      return "Este endereço ainda precisa ser autorizado no Firebase.";
    if (code.includes("operation-not-allowed"))
      return "Ative este método de login no Firebase.";
    return "Não foi possível entrar. Tente novamente.";
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if(mode!=="login"&&mode!=="register")return;
    setBusy(true);
    setError("");
    try {
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        if (name.trim())
          await updateProfile(credential.user, { displayName: name.trim() });
        await sendEmailVerification(credential.user);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      close();
    } catch (value) {
      setError(authMessage(value));
    } finally {
      setBusy(false);
    }
  };
  const google = async () => {
    setBusy(true);
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
      close();
    } catch (value) {
      setError(authMessage(value));
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    if (!email) {
      setError("Digite seu e-mail primeiro.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendPasswordResetEmail(auth, email);
      setError("Enviamos as instruções de recuperação para seu e-mail.");
    } catch (value) {
      setError(authMessage(value));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={required?"auth-gate":"modal"} onMouseDown={required?undefined:close}>
      <section className="auth-card" onMouseDown={(e) => e.stopPropagation()}>
        {!required&&<button className="x" onClick={close} aria-label="Fechar">
          <X />
        </button>}
        <img className="auth-logo" src="/app-icon.png" alt="Nerdora"/>
        {mode==="terms"||mode==="privacy"?<>
          <h2>{mode==="terms"?"Termos de Uso":"Política de Privacidade"}</h2>
          <div className="legal-copy">{mode==="terms"?<>
            <p>Ao usar a Nerdora, você concorda em respeitar a comunidade, publicar somente conteúdo permitido e não tentar comprometer contas, dados ou serviços.</p>
            <p>Informações sobre animes podem vir de fontes externas. Publicações, links e mídias enviados por usuários podem ser moderados ou removidos para proteger a plataforma.</p>
          </>:<>
            <p>A Nerdora usa o Firebase para autenticar sua conta e armazena os dados necessários ao perfil, listas, publicações, mensagens e preferências.</p>
            <p>A visibilidade respeita suas configurações de privacidade. Dados não são exibidos a usuários deslogados, e solicitações de acesso ou exclusão poderão ser tratadas pelos canais oficiais da Nerdora.</p>
          </>}</div>
          <button className="enter" onClick={()=>changeMode("login")}>Voltar para entrar</button>
        </>:<>
        <h2>{mode === "register" ? "Crie sua conta" : mode==="reset"?"Recupere sua senha":"Entre na Nerdora"}</h2>
        <p>{mode==="reset"?"Informe o e-mail cadastrado para receber as instruções.":"Organize seus animes, compartilhe opiniões e encontre sua comunidade."}</p>
        {mode==="reset"?<form onSubmit={(event)=>{event.preventDefault();reset();}}>
          <label>E-mail<input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="seu@email.com" required/></label>
          <button className="enter" disabled={busy}>{busy?"Aguarde...":"Enviar recuperação"}</button>
        </form>:<form onSubmit={submit}>
          {mode === "register" && (
            <label>
              Nome
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como quer ser chamado?"
                required
              />
            </label>
          )}
          <label>
            E-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              minLength={6}
              required
            />
          </label>
          <button className="enter" disabled={busy}>
            {busy
              ? "Aguarde..."
              : mode === "register"
                ? "Criar conta"
                : "Entrar"}
          </button>
        </form>
        }
        {(mode==="login"||mode==="register")&&<button className="google-auth" onClick={google} disabled={busy}>
          Continuar com Google
        </button>}
        {error && <small className="auth-message">{error}</small>}
        </>}
        <nav className="auth-links" aria-label="Opções da conta">
          {mode!=="login"&&<button onClick={()=>changeMode("login")}>Entrar</button>}
          {mode!=="register"&&<button onClick={()=>changeMode("register")}>Criar conta</button>}
          {mode!=="reset"&&<button onClick={()=>changeMode("reset")}>Recuperar senha</button>}
          {mode!=="terms"&&<button onClick={()=>changeMode("terms")}>Termos</button>}
          {mode!=="privacy"&&<button onClick={()=>changeMode("privacy")}>Privacidade</button>}
        </nav>
      </section>
    </div>
  );
}
