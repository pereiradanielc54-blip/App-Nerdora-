export type FrameRarity = "Comum" | "Rara" | "Épica" | "Lendária";
export type ProfileFrame = { id: string; name: string; rarity: FrameRarity; price: number; colors: string[]; spriteIndex: number; photo: { x: number; y: number; size: number } };
export type ProfileTheme = { id: string; frameId: string; name: string; rarity: FrameRarity; colors: string[]; effect: string };

const make = (rarity: FrameRarity, price: number, entries: Array<[string, string, string, string?]>) =>
  entries.map(([id, name, a, b = a]) => ({ id, name, rarity, price, colors: [a, b] }));

// Cada arte tem uma abertura ligeiramente diferente. Estes valores foram medidos
// diretamente na transparência de cada PNG: centro X/Y e diâmetro seguro da foto.
const FRAME_PHOTO_FITS = [
  [56.33,60.70,57.26],[51.09,60.04,56.87],[48.47,60.26,56.49],[48.25,60.48,51.49],[47.38,60.04,57.64],
  [44.98,61.14,51.88],[54.37,55.46,53.41],[51.31,55.68,51.49],[48.25,54.80,54.57],[48.91,55.68,56.49],
  [53.06,48.47,49.96],[41.92,55.02,51.88],[53.49,48.47,51.49],[51.31,48.91,54.95],[47.16,49.13,56.10],
  [47.82,49.78,48.42],[49.78,49.78,41.48],[43.45,50.22,48.03],[47.82,42.14,46.88],[49.34,44.54,37.28],
  [46.07,44.98,46.50],[45.63,45.85,53.41],[45.41,45.85,47.27],[46.72,42.58,39.97],[53.93,44.10,48.03],
  [49.13,42.58,48.42],[43.67,43.23,37.28],[42.14,42.58,44.58],[49.78,48.91,36.90],[49.78,48.91,39.97],
] as const;

export const PROFILE_FRAMES: ProfileFrame[] = [
  ...make("Comum", 0, [["inicio","Simples","#dfe5ef"],["sakura","Clássica","#447dff"],["oceano","Minimalista","#7d24ff"],["folha","Otaku","#d5d7dc"],["brasa","Kawaii","#ff79bc"]]),
  ...make("Rara", 45, [["akatsuki","Nuvem Ninja","#bf243b"],["shinobi","Chamas","#ff4a00"],["espirito","Água","#35a8ff"],["tempestade","Folhas","#59b735"],["neon","Raios","#ffb225"],["deserto","Lunar","#d8d8ef"],["gelo","Sombras","#6c29a8"],["veneno","Ciber","#168fde"],["samurai","Kitsune","#ed3342"],["mecha","Sakura","#ff72c5"]]),
  ...make("Épica", 85, [["portal","Caçador","#238cff"],["slime","Alquimista","#ff344f"],["mana","Dragão","#dfa829"],["kitsune","Espadachim","#9b42e8"],["celestial","Mago","#864eff"],["caçador","Titã","#e24646"],["floresta","Sábio","#ffc247"]]),
  ...make("Lendária", 150, [["imperador","Eclipse","#6129e8"],["dragao","Divino","#ffb82e"],["eclipse","Senju","#9b51ff"],["divindade","Oni","#e01c37"],["infinito","Celestial","#4f9dff"],["rei-demonio","Imperador","#db2638"],["fenix","Fênix","#ff5b18"],["multiverso","Infinito","#695cff"]]),
].map((frame, spriteIndex) => ({
  ...frame,
  spriteIndex,
  photo: { x: FRAME_PHOTO_FITS[spriteIndex][0], y: FRAME_PHOTO_FITS[spriteIndex][1], size: FRAME_PHOTO_FITS[spriteIndex][2] },
}));

export const FREE_FRAME_IDS = PROFILE_FRAMES.filter((frame) => frame.price === 0).map((frame) => frame.id);
export const PROFILE_THEMES: ProfileTheme[] = [...PROFILE_FRAMES.map((frame) => ({
  id: `${frame.id}-theme`,
  frameId: frame.id,
  name: `Tema ${frame.name}`,
  rarity: frame.rarity,
  colors: frame.colors,
  effect: frame.rarity === "Lendária" ? "Partículas e brilho especial" : frame.rarity === "Épica" ? "Aura animada" : frame.rarity === "Rara" ? "Gradiente luminoso" : "Visual estático",
})), ...[["violeta","Violeta","#8b5cf6","#312e81"],["azul","Azul profundo","#38bdf8","#172554"],["verde","Floresta","#34d399","#064e3b"],["vermelho","Carmesim","#fb7185","#881337"],["laranja","Pôr do sol","#fb923c","#7c2d12"],["rosa","Rosa neon","#f472b6","#831843"],["dourado","Dourado","#facc15","#713f12"],["prata","Prata","#cbd5e1","#334155"],["turquesa","Turquesa","#2dd4bf","#134e4a"],["noturno","Noturno","#818cf8","#0f172a"]].map(([id,name,a,b])=>({id:`color-${id}`,frameId:"",name,rarity:"Comum" as const,colors:[a,b],effect:"Tema de cor gratuito"}))];
export const MISSIONS = [
  { id: "bio", name: "Apresente-se", description: "Escreva sua bio", reward: 4 },
  { id: "first-list", name: "Primeira escolha", description: "Adicione um anime a uma lista", reward: 4 },
  { id: "first-complete", name: "Primeira jornada", description: "Conclua um anime", reward: 6 },
  { id: "five-complete", name: "Pequena maratona", description: "Conclua 5 animes", reward: 8 },
  { id: "ten-planned", name: "Lista preparada", description: "Planeje assistir 10 animes", reward: 7 },
] as const;
