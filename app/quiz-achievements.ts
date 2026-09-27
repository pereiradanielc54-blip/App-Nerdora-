export type QuizAchievementDefinition = {
  id: string;
  rawId: string;
  icon: string;
  name: string;
  description: string;
  source: "quiz";
  validation: string;
};

export const QUIZ_ACHIEVEMENTS: readonly QuizAchievementDefinition[] = [
  {
    "id": "quiz:first_portal_jump",
    "rawId": "first_portal_jump",
    "icon": "🚪",
    "name": "Primeiro Salto no Portal",
    "description": "Finalize sua primeira tentativa principal sem abandonar a run.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:four_trials_survivor",
    "rawId": "four_trials_survivor",
    "icon": "🛡",
    "name": "Sobrevivente das Quatro Provas",
    "description": "Conclua os quatro níveis em uma única run.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:immortal_heart",
    "rawId": "immortal_heart",
    "icon": "♥",
    "name": "Coração Imortal",
    "description": "Vença uma run completa terminando com exatamente 1 vida.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:impossible_return",
    "rawId": "impossible_return",
    "icon": "↺",
    "name": "Retorno Impossível",
    "description": "Chegue a 1 vida durante a run e ainda assim conclua os quatro níveis.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:no_room_for_error",
    "rawId": "no_room_for_error",
    "icon": "✓",
    "name": "Sem Direito a Erro",
    "description": "Complete qualquer nível sem errar nenhuma pergunta.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:four_perfect_domains",
    "rawId": "four_perfect_domains",
    "icon": "◇",
    "name": "Quatro Domínios Perfeitos",
    "description": "Consiga um nível perfeito em cada uma das quatro dificuldades.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:multiverse_oracle",
    "rawId": "multiverse_oracle",
    "icon": "🔮",
    "name": "Oráculo do Multiverso",
    "description": "Faça 70/70 em uma run principal completa.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:boss_hunter_run",
    "rawId": "boss_hunter_run",
    "icon": "⚔",
    "name": "Caçador de Chefes",
    "description": "Derrote os 4 Boss da mesma run principal.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:boss_executioner_100",
    "rawId": "boss_executioner_100",
    "icon": "🗡",
    "name": "Carrasco dos Boss",
    "description": "Derrote 100 Boss Questions ao longo da conta.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:last_second_eyes",
    "rawId": "last_second_eyes",
    "icon": "👁",
    "name": "Olhos no Último Segundo",
    "description": "Acerte uma pergunta cronometrada com exatamente 1 segundo restante.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:otaku_reflex",
    "rawId": "otaku_reflex",
    "icon": "⚡",
    "name": "Reflexo Otaku",
    "description": "Consiga o bônus máximo de tempo em 15 respostas da mesma run.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:perfect_flow",
    "rawId": "perfect_flow",
    "icon": "✦",
    "name": "Fluxo Perfeito",
    "description": "Alcance combo x10.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:beyond_limit",
    "rawId": "beyond_limit",
    "icon": "🔥",
    "name": "Além do Limite",
    "description": "Alcance combo x20.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:multiverse_combo",
    "rawId": "multiverse_combo",
    "icon": "💥",
    "name": "Combo do Multiverso",
    "description": "Alcance combo x30.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:never_break_rhythm",
    "rawId": "never_break_rhythm",
    "icon": "♾",
    "name": "Nunca Quebre o Ritmo",
    "description": "Alcance combo x40.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:all_or_nothing",
    "rawId": "all_or_nothing",
    "icon": "🎲",
    "name": "Tudo ou Nada",
    "description": "Aceite a Aposta Otaku final e vença.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:portal_gambler",
    "rawId": "portal_gambler",
    "icon": "🎴",
    "name": "Apostador do Portal",
    "description": "Vença 10 Apostas Otaku.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:fearless_end",
    "rawId": "fearless_end",
    "icon": "☠",
    "name": "Sem Medo do Fim",
    "description": "Vença 50 Apostas Otaku.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:broken_stopwatch",
    "rawId": "broken_stopwatch",
    "icon": "⏱",
    "name": "Cronômetro Quebrado",
    "description": "Conclua Elite e Lenda sem timeout.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:lightning_ascension",
    "rawId": "lightning_ascension",
    "icon": "⚡",
    "name": "Ascensão Relâmpago",
    "description": "Conclua uma run principal em menos de 8 minutos.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:surgical_precision",
    "rawId": "surgical_precision",
    "icon": "🎯",
    "name": "Precisão Cirúrgica",
    "description": "Vença uma run principal com pelo menos 95% de acerto.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:ninety_nine_not_enough",
    "rawId": "ninety_nine_not_enough",
    "icon": "💯",
    "name": "99% Não Basta",
    "description": "Conclua 5 runs diferentes com pelo menos 95%.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:portal_knows_me",
    "rawId": "portal_knows_me",
    "icon": "🌀",
    "name": "O Portal Me Conhece",
    "description": "Finalize 100 runs principais.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:multiverse_inhabitant",
    "rawId": "multiverse_inhabitant",
    "icon": "🌌",
    "name": "Habitante do Multiverso",
    "description": "Finalize 500 runs principais.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:duel_challenger",
    "rawId": "duel_challenger",
    "icon": "⚔",
    "name": "Desafiador",
    "description": "Vença seu primeiro Duelo Otaku.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:dangerous_rival",
    "rawId": "dangerous_rival",
    "icon": "🥊",
    "name": "Rival Perigoso",
    "description": "Vença 25 Duelos Otaku.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:otaku_nemesis",
    "rawId": "otaku_nemesis",
    "icon": "☄",
    "name": "Nêmesis Otaku",
    "description": "Vença 100 Duelos Otaku.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:portal_undefeated",
    "rawId": "portal_undefeated",
    "icon": "🏆",
    "name": "Invicto no Portal",
    "description": "Conquiste 10 vitórias consecutivas em Duelos.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:record_hunter",
    "rawId": "record_hunter",
    "icon": "📈",
    "name": "Caçador de Recordes",
    "description": "Supere algum recorde pessoal em 10 resultados.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:yesterday_limit",
    "rawId": "yesterday_limit",
    "icon": "🚀",
    "name": "Meu Limite Era Ontem",
    "description": "Supere algum recorde pessoal em 25 resultados.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:otaku_discipline",
    "rawId": "otaku_discipline",
    "icon": "📅",
    "name": "Disciplina Otaku",
    "description": "Complete o Desafio Diário por 7 dias consecutivos.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:no_missing_episode",
    "rawId": "no_missing_episode",
    "icon": "📺",
    "name": "Sem Faltar Episódio",
    "description": "Mantenha 30 Desafios Diários seguidos.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:portals_365",
    "rawId": "portals_365",
    "icon": "🌠",
    "name": "365 Portais",
    "description": "Complete 365 Desafios Diários.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:world_collector",
    "rawId": "world_collector",
    "icon": "🗺",
    "name": "Colecionador de Mundos",
    "description": "Acerte perguntas de 50 animes diferentes.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:boundless_knowledge",
    "rawId": "boundless_knowledge",
    "icon": "📚",
    "name": "Conhecimento Sem Fronteiras",
    "description": "Acerte perguntas de 100 animes diferentes.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:all_categories_master",
    "rawId": "all_categories_master",
    "icon": "🧠",
    "name": "Mestre de Todas as Categorias",
    "description": "Acerte perguntas de pelo menos 6 categorias.",
    "source": "quiz",
    "validation": "local"
  },
  {
    "id": "quiz:rank_top100",
    "rawId": "rank_top100",
    "icon": "🏅",
    "name": "Nome no Mural",
    "description": "Entre oficialmente no Top 100 online.",
    "source": "quiz",
    "validation": "server"
  },
  {
    "id": "quiz:rank_top10",
    "rawId": "rank_top10",
    "icon": "🔟",
    "name": "Marca dos Dez",
    "description": "Entre oficialmente no Top 10 online.",
    "source": "quiz",
    "validation": "server"
  },
  {
    "id": "quiz:rank_sss",
    "rawId": "rank_sss",
    "icon": "👑",
    "name": "SSS",
    "description": "Alcance oficialmente o posto SSS online.",
    "source": "quiz",
    "validation": "server"
  },
  {
    "id": "quiz:ranking_legend",
    "rawId": "ranking_legend",
    "icon": "🏛",
    "name": "Lenda do Ranking",
    "description": "Permaneça no Top 10 ao fechar múltiplas temporadas.",
    "source": "quiz",
    "validation": "server"
  }
] as const;
