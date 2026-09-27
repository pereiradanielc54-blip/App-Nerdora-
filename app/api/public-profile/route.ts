import { getD1 } from "../../../db";
import { viewer, audience, blocked, json } from "../../social-server";
import { FREE_FRAME_IDS } from "../../profile-catalog";
import {calculateAge} from "../../profile-personal";

const parse = (value: string | null, fallback: string[] = []) => {
  try { const data = JSON.parse(value || "[]"); return Array.isArray(data) ? data : fallback; } catch { return fallback; }
};
export async function GET(request: Request) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId")?.slice(0, 128);
  const username = url.searchParams.get("username")?.toLowerCase().slice(0, 24);
  if (!userId && !username) return Response.json({ error: "Perfil não informado." }, { status: 400 });
  try {
    const db = getD1();
    const who=await viewer(request);
    const row = await db.prepare(
      `SELECT u.id, u.display_name, p.username, p.public_name, p.lists_public, p.bio, p.photo_key, p.google_photo_url, p.cover_key, p.achievements,
       p.featured_achievement, p.equipped_frame, p.equipped_theme, p.birth_date, p.state_uf, p.city_name, p.show_age, p.show_city, l.planned, l.watching, l.completed
       FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
       LEFT JOIN user_lists l ON l.user_id = u.id WHERE ${username ? "p.username = ?" : "u.id = ?"}`,
    ).bind(username || userId).first<any>();
    if (!row) return Response.json({ error: "Perfil não encontrado." }, { status: 404 });
    if(await blocked(row.id,who)) return json({error:"Perfil indisponível."},404);
    const setting=await db.prepare("SELECT lists_visibility,suspended FROM social_settings WHERE user_id=?").bind(row.id).first<any>();
    if(setting?.suspended) return json({error:"Perfil indisponível."},404);
    const canSee=await audience(row.id,who,!setting||setting.lists_visibility==='legacy'?(row.lists_public?'public':'private'):setting.lists_visibility);
    const counts=await db.prepare(`SELECT (SELECT count(*) FROM follows WHERE following_id=?) followers,(SELECT count(*) FROM follows WHERE follower_id=?) following_count,(SELECT count(*) FROM follows f WHERE f.follower_id=? AND EXISTS(SELECT 1 FROM follows r WHERE r.follower_id=f.following_id AND r.following_id=?)) friends,EXISTS(SELECT 1 FROM follows WHERE follower_id=? AND following_id=?) following,EXISTS(SELECT 1 FROM follows WHERE follower_id=? AND following_id=?) follows_you`).bind(row.id,row.id,row.id,row.id,who,row.id,row.id,who).first<any>();
    const extras=canSee?(await db.prepare("SELECT title,favorite,abandoned,episodes,rating,started_at,completed_at FROM library_details WHERE user_id=?").bind(row.id).all()).results:[];
    return json({ profile: {
      followers:counts.followers,followingCount:counts.following_count,friends:counts.friends,following:!!counts.following,followsYou:!!counts.follows_you,library:extras,
      userId: row.id, username: row.username || "", name: row.public_name || row.display_name || "Otaku", bio: row.bio || "",
      photoUrl: row.photo_key ? `/api/profile/photo?key=${encodeURIComponent(row.photo_key)}` : (row.google_photo_url || ""),
      coverUrl: row.cover_key ? `/api/profile/photo?key=${encodeURIComponent(row.cover_key)}` : "",
      achievements: parse(row.achievements), featuredAchievement: row.featured_achievement || null,
      equippedFrame: row.equipped_frame || FREE_FRAME_IDS[0],
      equippedTheme: row.equipped_theme || "inicio-theme",
      age: row.show_age ? calculateAge(row.birth_date) : null,
      location: row.show_city && row.city_name && row.state_uf ? `${row.city_name}, ${row.state_uf}` : "",
      stats: { planned: canSee?parse(row.planned).length:null, watching: canSee?parse(row.watching).length:null, completed: canSee?parse(row.completed).length:null },
      listsPublic: canSee,
      lists: canSee ? { planned: parse(row.planned), watching: parse(row.watching), completed: parse(row.completed) } : null,
    }});
  } catch { return Response.json({ error: "Perfil temporariamente indisponível." }, { status: 503 }); }
}
