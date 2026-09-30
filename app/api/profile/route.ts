import {isekaiCount} from "../../achievement-server";
import {socialIdentity} from "../../social-server";
import { getD1 } from "../../../db";
import { requireFirebaseIdentity } from "../../firebase-server";
import { FREE_FRAME_IDS, PROFILE_FRAMES, PROFILE_THEMES } from "../../profile-catalog";
import { QUIZ_ACHIEVEMENTS } from "../../quiz-achievements";\nimport { CHIBI_RAIDERS_ACHIEVEMENTS } from "../../chibi-raiders-achievements";
import {calculateAge} from "../../profile-personal";
import {IBGE_STATES} from "../../ibge-locations";

type Lists = { planned: string[]; watching: string[]; completed: string[] };
type ProfileInput = {
  bio?: unknown;
  achievements?: unknown;
  featuredAchievement?: unknown;
  publicName?: unknown;
  listsPublic?: unknown;
  equippedTheme?: unknown;
  birthDate?: unknown; gender?: unknown; pronouns?: unknown;
  stateIbgeId?: unknown; stateUf?: unknown; stateName?: unknown;
  cityIbgeId?: unknown; cityName?: unknown;
  showAge?: unknown; showCity?: unknown; nearbyEnabled?: unknown;
};
const cleanList = (value: unknown) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim().slice(0, 180))
            .filter(Boolean),
        ),
      ].slice(0, 1500)
    : [];
const parseList = (value: string | null) => {
  try {
    return cleanList(JSON.parse(value || "[]"));
  } catch {
    return [];
  }
};
const cleanAchievements = (value: unknown) =>
  Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 80)))].slice(0, 120)
    : [];
const parseAchievements = (value: string | null) => {
  try {
    return cleanAchievements(JSON.parse(value || "[]"));
  } catch {
    return [];
  }
};

export async function GET(request: Request) {
  try {
    const identity = await requireFirebaseIdentity(request);
    const db = getD1();
    const [row, profile] = await Promise.all([
      db.prepare("SELECT planned, watching, completed FROM user_lists WHERE user_id = ?")
        .bind(identity.userId)
        .first<{ planned: string; watching: string; completed: string }>(),
      db.prepare("SELECT username, public_name, lists_public, bio, photo_key, cover_key, achievements, featured_achievement, owned_frames, equipped_frame, equipped_theme, coins, claimed_missions, birth_date, gender, pronouns, state_ibge_id, state_uf, state_name, city_ibge_id, city_name, show_age, show_city, nearby_enabled FROM user_profiles WHERE user_id = ?")
        .bind(identity.userId)
        .first<any>(),
    ]);
    return Response.json({
      user: identity,
      exists: !!row,
      lists: row
        ? {
            planned: parseList(row.planned),
            watching: parseList(row.watching),
            completed: parseList(row.completed),
          }
        : null,
      profile: {
        username: profile?.username || "",
        publicName: profile?.public_name || identity.displayName,
        listsPublic: !!profile?.lists_public,
        bio: profile?.bio || "",
        photoUrl: profile?.photo_key
          ? `/api/profile/photo?key=${encodeURIComponent(profile.photo_key)}`
          : identity.photoUrl,
        coverUrl: profile?.cover_key ? `/api/profile/photo?key=${encodeURIComponent(profile.cover_key)}` : "",
        achievements: parseAchievements(profile?.achievements || null),
        featuredAchievement: profile?.featured_achievement || null,
        ownedFrames: profile ? parseAchievements(profile.owned_frames) : FREE_FRAME_IDS,
        equippedFrame: profile?.equipped_frame || "inicio",
        equippedTheme: profile?.equipped_theme || "inicio-theme",
        coins: profile?.coins || 0,
        claimedMissions: profile ? parseAchievements(profile.claimed_missions) : [],
        userId: identity.userId,
        birthDate: profile?.birth_date || "",
        gender: profile?.gender || "",
        pronouns: profile?.pronouns || "",
        stateIbgeId: profile?.state_ibge_id || null,
        stateUf: profile?.state_uf || "",
        stateName: profile?.state_name || "",
        cityIbgeId: profile?.city_ibge_id || null,
        cityName: profile?.city_name || "",
        showAge: !!profile?.show_age,
        showCity: !!profile?.show_city,
        nearbyEnabled: !!profile?.nearby_enabled,
      },
    });
  } catch (error) {
    const unauthorized =
      error instanceof Error && error.message === "unauthorized";
    return Response.json(
      {
        error: unauthorized
          ? "Sessão inválida"
          : "Dados temporariamente indisponíveis",
      },
      { status: unauthorized ? 401 : 503 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const body = (await request.json()) as Partial<Lists> & { profile?: ProfileInput };
    const lists: Lists = {
      planned: cleanList(body.planned),
      watching: cleanList(body.watching),
      completed: cleanList(body.completed),
    };
    const db = getD1();
    const profile = body.profile || {};
    const bio = typeof profile.bio === "string" ? profile.bio.trim().slice(0, 240) : "";
    const current=await db.prepare("SELECT owned_frames,achievements FROM user_profiles WHERE user_id=?").bind(identity.userId).first<any>();
    const owned=current?parseAchievements(current.owned_frames):FREE_FRAME_IDS;
    const quizAchievementIds=new Set(QUIZ_ACHIEVEMENTS.map(item=>item.id));
    const achievements=parseAchievements(current?.achievements||null).filter(id=>["primeira-jornada","ser-de-outro-mundo","caminhao-kun","maratonista","explorador","lenda-otaku"].includes(id)||quizAchievementIds.has(id));
    for(const [id,eligible] of [["primeira-jornada",lists.completed.length>=1],["maratonista",lists.completed.length>=10],["explorador",new Set([...lists.completed,...lists.watching,...lists.planned]).size>=10],["lenda-otaku",lists.completed.length>=50]] as const)if(eligible&&!achievements.includes(id))achievements.push(id);
    if(lists.completed.length&&!achievements.includes("caminhao-kun")){
      const count=await isekaiCount(lists.completed,false);if(count>=1&&!achievements.includes("ser-de-outro-mundo"))achievements.push("ser-de-outro-mundo");if(count>=5)achievements.push("caminhao-kun");
    }
    const publicName = typeof profile.publicName === "string" ? profile.publicName.trim().slice(0, 50) : identity.displayName;
    const listsPublic = profile.listsPublic === true ? 1 : 0;
    const featured =
      typeof profile.featuredAchievement === "string" && achievements.includes(profile.featuredAchievement)
        ? profile.featuredAchievement
        : null;
    const equippedFrame =
      typeof (profile as any).equippedFrame === "string" && owned.includes((profile as any).equippedFrame)
        ? (profile as any).equippedFrame
        : "inicio";
    const equippedTheme = typeof profile.equippedTheme === "string" && PROFILE_THEMES.some((theme) => theme.id === profile.equippedTheme && (!theme.frameId || owned.includes(theme.frameId)))
      ? profile.equippedTheme : "inicio-theme";
    const birthDate=typeof profile.birthDate==="string"?profile.birthDate.trim():"";
    if(birthDate&&calculateAge(birthDate)===null)return Response.json({error:"Informe uma data de nascimento válida."},{status:400});
    const gender=typeof profile.gender==="string"?profile.gender.trim().slice(0,40):"";
    const pronouns=typeof profile.pronouns==="string"?profile.pronouns.trim().slice(0,40):"";
    const requestedState=IBGE_STATES.find(state=>state.id===Number(profile.stateIbgeId)&&state.sigla===profile.stateUf);
    const stateIbgeId=requestedState?.id||null;
    const stateUf=requestedState?.sigla||"";
    const stateName=requestedState?.nome||"";
    const cityIbgeId=stateIbgeId&&Number.isInteger(Number(profile.cityIbgeId))&&Number(profile.cityIbgeId)>0?Number(profile.cityIbgeId):null;
    const cityName=cityIbgeId&&typeof profile.cityName==="string"?profile.cityName.trim().slice(0,80):"";
    const showAge=profile.showAge===true&&!!birthDate?1:0,showCity=profile.showCity===true&&!!cityIbgeId?1:0,nearbyEnabled=profile.nearbyEnabled===true&&!!cityIbgeId?1:0;
    await db.batch([
      db
        .prepare(
          `INSERT INTO users (id, email, display_name, first_seen_at, last_seen_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(id) DO UPDATE SET email = excluded.email, display_name = excluded.display_name, last_seen_at = CURRENT_TIMESTAMP`,
        )
        .bind(identity.userId, identity.email, identity.displayName),
      db
        .prepare(
          `INSERT INTO user_lists (user_id, planned, watching, completed, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET planned = excluded.planned, watching = excluded.watching,
        completed = excluded.completed, updated_at = CURRENT_TIMESTAMP`,
        )
        .bind(
          identity.userId,
          JSON.stringify(lists.planned),
          JSON.stringify(lists.watching),
          JSON.stringify(lists.completed),
        ),
      db.prepare(
        `INSERT INTO user_profiles (user_id, public_name, lists_public, bio, google_photo_url, achievements, featured_achievement, equipped_frame, equipped_theme, birth_date, gender, pronouns, state_ibge_id, state_uf, state_name, city_ibge_id, city_name, show_age, show_city, nearby_enabled, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET public_name = excluded.public_name, lists_public = excluded.lists_public, bio = excluded.bio, achievements = excluded.achievements,
        google_photo_url = excluded.google_photo_url, featured_achievement = excluded.featured_achievement, equipped_frame = CASE
          WHEN instr(owned_frames, '"' || excluded.equipped_frame || '"') > 0 THEN excluded.equipped_frame
          ELSE equipped_frame END, equipped_theme = excluded.equipped_theme, birth_date=excluded.birth_date, gender=excluded.gender, pronouns=excluded.pronouns,
          state_ibge_id=excluded.state_ibge_id,state_uf=excluded.state_uf,state_name=excluded.state_name,city_ibge_id=excluded.city_ibge_id,city_name=excluded.city_name,
          show_age=excluded.show_age,show_city=excluded.show_city,nearby_enabled=excluded.nearby_enabled,updated_at = CURRENT_TIMESTAMP`,
      ).bind(identity.userId, publicName, listsPublic, bio, identity.photoUrl, JSON.stringify(achievements), featured, equippedFrame, equippedTheme,birthDate||null,gender||null,pronouns||null,stateIbgeId,stateUf||null,stateName||null,cityIbgeId,cityName||null,showAge,showCity,nearbyEnabled),
    ]);
    const previousAchievements=parseAchievements(current?.achievements||null);
    for(const id of achievements.filter(id=>!previousAchievements.includes(id)))await db.prepare("INSERT INTO notifications(user_id,type,title,message,reference_id) SELECT ?,'achievement','Nova conquista','Uma nova conquista foi desbloqueada no seu perfil.',? WHERE NOT EXISTS(SELECT 1 FROM social_settings WHERE user_id=? AND notifications_enabled=0)").bind(identity.userId,id,identity.userId).run();
    return Response.json({ ok: true, lists, profile: { bio, achievements, featuredAchievement: featured,birthDate,gender,pronouns,stateIbgeId,stateUf,stateName,cityIbgeId,cityName,showAge:!!showAge,showCity:!!showCity,nearbyEnabled:!!nearbyEnabled } });
  } catch (error) {
    const unauthorized =
      error instanceof Error && error.message === "unauthorized";
    return Response.json(
      {
        error: unauthorized
          ? "Sessão inválida"
          : "Não foi possível sincronizar suas listas",
      },
      { status: unauthorized ? 401 : 503 },
    );
  }
}
