export type ChibiRaidersAchievementDefinition = {
  id: string;
  rawId: string;
  icon: string;
  name: string;
  description: string;
  source: "chibi-raiders";
  validation: "local" | "server";
};

export const CHIBI_RAIDERS_ACHIEVEMENTS: readonly ChibiRaidersAchievementDefinition[] = [
  {id:"chibi:first_victory",rawId:"first_victory",icon:"⚔️",name:"Primeira Vitória",description:"Vença sua primeira batalha da Campanha.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:campaign_15",rawId:"campaign_15",icon:"🗺️",name:"A Jornada Começa",description:"Conclua 15 fases da Campanha.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:collector_20",rawId:"collector_20",icon:"🦸",name:"Salão em Crescimento",description:"Obtenha 20 heróis.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:full_roster",rawId:"full_roster",icon:"👑",name:"Coleção Completa",description:"Obtenha os 40 heróis.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:six_star_hero",rawId:"six_star_hero",icon:"⭐",name:"Seis Estrelas",description:"Eleve um herói a 6★.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:angel_bond",rawId:"angel_bond",icon:"👼",name:"Pacto Angelical",description:"Eleve um Angel ao Rank 3 ou superior.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:tower_10",rawId:"tower_10",icon:"🏛️",name:"Ascensão da Torre",description:"Alcance o andar 10 da Torre Eterna.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:arena_10",rawId:"arena_10",icon:"🏟️",name:"Gladiador de Nerdora",description:"Conquiste 10 vitórias na Arena.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:boss_slayer",rawId:"boss_slayer",icon:"🐉",name:"Caçador do Vazio",description:"Derrote um Chefe Épico.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:first_rebirth",rawId:"first_rebirth",icon:"♻️",name:"Renascido",description:"Complete o primeiro Renascimento de um herói.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:constellation_master",rawId:"constellation_master",icon:"✦",name:"Mapa das Estrelas",description:"Complete os 12 nós de Constelação de um herói.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:divine_avatar",rawId:"divine_avatar",icon:"☀️",name:"Avatar Divino",description:"Alcance pelo menos 3 Selos de Divindade.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:artifact_ascended",rawId:"artifact_ascended",icon:"🧿",name:"Legado Ascendente",description:"Ascenda um Artefato pela primeira vez.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:relic_five_star",rawId:"relic_five_star",icon:"🏺",name:"Relíquia Lendária",description:"Eleve uma Relíquia a 5★.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:chronicle_complete",rawId:"chronicle_complete",icon:"📖",name:"Lenda Registrada",description:"Complete os 5 capítulos da Crônica de um herói.",source:"chibi-raiders",validation:"local"},
  {id:"chibi:archive_50",rawId:"archive_50",icon:"📚",name:"Arquivo de Nerdora",description:"Registre 50 capítulos de Crônicas.",source:"chibi-raiders",validation:"local"},
] as const;
