import {getD1} from "../../../db";
import {socialIdentity,json,failure,SocialError,limit,blocked,notify} from "../../social-server";
const person=(r:any)=>({userId:r.user_id,username:r.username,publicName:r.public_name||"Otaku",photoUrl:r.photo_key?`/api/profile/photo?key=${encodeURIComponent(r.photo_key)}`:r.google_photo_url||"",equippedFrame:r.equipped_frame||"inicio",following:!!r.following,followsYou:!!r.follows_you,location:r.show_city&&r.city_name&&r.state_uf?`${r.city_name}, ${r.state_uf}`:""});
const countsFor=async(db:any,userId:string)=>db.prepare(`SELECT (SELECT count(*) FROM follows WHERE following_id=?) followers,(SELECT count(*) FROM follows WHERE follower_id=?) following,(SELECT count(*) FROM follows f WHERE f.follower_id=? AND EXISTS(SELECT 1 FROM follows r WHERE r.follower_id=f.following_id AND r.following_id=?)) friends`).bind(userId,userId,userId,userId).first();
export async function GET(request:Request){try{
 const i=await socialIdentity(request),db=getD1(),url=new URL(request.url),q=(url.searchParams.get("q")||"").trim().replace(/^@/,"").slice(0,50).toLowerCase(),mode=url.searchParams.get("mode")||"suggested";
 if(!["counts","search","suggested","nearby","followers","following","friends"].includes(mode))throw new SocialError("Lista social inválida.");
 let subjectId=i.userId,subjectUsername="";const requested=(url.searchParams.get("username")||"").trim().replace(/^@/,"").toLowerCase().slice(0,24);
 if(requested){const subject=await db.prepare(`SELECT p.user_id,p.username FROM user_profiles p WHERE p.username=? AND NOT EXISTS(SELECT 1 FROM social_settings s WHERE s.user_id=p.user_id AND s.suspended=1)`).bind(requested).first<any>();if(!subject||await blocked(i.userId,subject.user_id))throw new SocialError("Perfil indisponível.",404);subjectId=subject.user_id;subjectUsername=subject.username;}
 const counts=await countsFor(db,subjectId);if(mode==="counts")return json({people:[],counts,subjectUsername});
 const args:any[]=[i.userId,i.userId,i.userId,i.userId];let filter="",order="CASE WHEN p.username=? THEN 0 WHEN p.username LIKE ? THEN 1 ELSE 2 END",orderArgs:any[]=[q,q?`${q}%`:""];
 if(mode==="followers"){filter="AND EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=p.user_id AND f.following_id=?)";args.push(subjectId);}
 else if(mode==="following"){filter="AND EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=p.user_id)";args.push(subjectId);}
 else if(mode==="friends"){filter=`AND EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=p.user_id) AND EXISTS(SELECT 1 FROM follows r WHERE r.follower_id=p.user_id AND r.following_id=?)`;args.push(subjectId,subjectId);}
 else if(mode==="search"){if(!q)return json({people:[],counts,subjectUsername});const escaped=q.replace(/[\\%_]/g,"\\$&"),pattern=`%${escaped}%`;filter="AND p.user_id!=? AND (p.username LIKE ? ESCAPE '\\' OR lower(p.public_name) LIKE ? ESCAPE '\\')";args.push(i.userId,pattern,pattern);}
 else if(mode==="nearby"){
  const mine=await db.prepare("SELECT state_ibge_id,city_ibge_id FROM user_profiles WHERE user_id=?").bind(i.userId).first<any>();
  if(!mine?.state_ibge_id||!mine?.city_ibge_id)return json({people:[],counts,subjectUsername,locationMissing:true});
  filter="AND p.user_id!=? AND p.nearby_enabled=1 AND (p.city_ibge_id=? OR p.state_ibge_id=?)";args.push(i.userId,mine.city_ibge_id,mine.state_ibge_id);
  order="CASE WHEN p.city_ibge_id=? THEN 0 WHEN p.state_ibge_id=? THEN 1 ELSE 2 END,p.public_name,p.username";orderArgs=[mine.city_ibge_id,mine.state_ibge_id];
 }
 else{filter="AND p.user_id!=? AND NOT EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=p.user_id)";args.push(i.userId,i.userId);}
 const rows=await db.prepare(`SELECT p.*,EXISTS(SELECT 1 FROM follows WHERE follower_id=? AND following_id=p.user_id) following,EXISTS(SELECT 1 FROM follows WHERE follower_id=p.user_id AND following_id=?) follows_you FROM user_profiles p WHERE p.username IS NOT NULL AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.target_id=p.user_id) OR (b.target_id=? AND b.user_id=p.user_id)) AND NOT EXISTS(SELECT 1 FROM social_settings st WHERE st.user_id=p.user_id AND st.suspended=1) ${filter} ORDER BY ${order} LIMIT 80`).bind(...args,...orderArgs).all<any>();
 return json({people:rows.results.map(person),counts,subjectUsername});
}catch(e){return failure(e);}}
export async function POST(request:Request){try{
 const i=await socialIdentity(request);await limit(i.userId,"social",20);const b=await request.json() as any,db=getD1();
 if(b.action==="report"){
  const type=String(b.targetType),target=String(b.targetId||"").slice(0,128),reason=String(b.reason||"").trim().slice(0,500);
  if(!["post","profile","comment","message"].includes(type)||!target||reason.length<3)throw new SocialError("Informe o conteúdo e o motivo da denúncia.");
  await db.prepare("INSERT INTO reports(user_id,target_type,target_id,reason) VALUES(?,?,?,?)").bind(i.userId,type,target,reason).run();return json({ok:true});
 }
 const target=await db.prepare("SELECT user_id FROM user_profiles WHERE username=?").bind(String(b.username||"").toLowerCase()).first<any>();
 if(!target||target.user_id===i.userId)throw new SocialError("Perfil inválido.");const t=target.user_id;
 if(b.action==="follow"){
  if(await blocked(i.userId,t))throw new SocialError("Esta conexão não está disponível.",403);
  const r=await db.prepare("INSERT OR IGNORE INTO follows(follower_id,following_id) VALUES(?,?)").bind(i.userId,t).run();
  if(r.meta.changes){const mutual=await db.prepare("SELECT 1 FROM follows WHERE follower_id=? AND following_id=?").bind(t,i.userId).first();await notify(t,i.userId,"follow",mutual?"Vocês se seguem":"Novo seguidor",`${i.displayName} começou a seguir você.`,i.userId);}
 }else if(b.action==="unfollow")await db.batch([db.prepare("DELETE FROM follows WHERE follower_id=? AND following_id=?").bind(i.userId,t),db.prepare("DELETE FROM friendships WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)").bind(i.userId,t,t,i.userId)]);
 else if(b.action==="block")await db.batch([db.prepare("INSERT OR IGNORE INTO blocks(user_id,target_id) VALUES(?,?)").bind(i.userId,t),db.prepare("DELETE FROM follows WHERE (follower_id=? AND following_id=?) OR (follower_id=? AND following_id=?)").bind(i.userId,t,t,i.userId),db.prepare("DELETE FROM friendships WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)").bind(i.userId,t,t,i.userId)]);
 else if(b.action==="unblock")await db.prepare("DELETE FROM blocks WHERE user_id=? AND target_id=?").bind(i.userId,t).run();
 else throw new SocialError("Ação inválida.");const relation=await db.prepare(`SELECT EXISTS(SELECT 1 FROM follows WHERE follower_id=? AND following_id=?) following,EXISTS(SELECT 1 FROM follows WHERE follower_id=? AND following_id=?) follows_you`).bind(i.userId,t,t,i.userId).first<any>();return json({ok:true,following:!!relation.following,followsYou:!!relation.follows_you,counts:await countsFor(db,i.userId)});
}catch(e){return failure(e);}}
