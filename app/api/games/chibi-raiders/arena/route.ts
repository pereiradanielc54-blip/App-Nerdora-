import {getD1} from "../../../../../db";
import {socialIdentity, failure, json, SocialError} from "../../../../social-server";

const DAILY_LIMIT=5;
const seasonId=()=>new Date().toISOString().slice(0,7);
const dayKey=()=>new Date().toISOString().slice(0,10);
const num=(v:unknown,min:number,max:number,def=0)=>Math.min(max,Math.max(min,Number.isFinite(Number(v))?Number(v):def));

async function ensurePlayer(userId:string){
 const db=getD1(),season=seasonId(),day=dayKey();
 await db.prepare("INSERT INTO game_arena_profiles(user_id,season_id,rating,daily_key) VALUES(?,?,1200,?) ON CONFLICT(user_id) DO NOTHING").bind(userId,season,day).run();
 const row=await db.prepare("SELECT season_id,daily_key FROM game_arena_profiles WHERE user_id=?").bind(userId).first<any>();
 if(row?.season_id!==season)await db.prepare("UPDATE game_arena_profiles SET season_id=?,rating=1200,wins=0,losses=0,defense_wins=0,defense_losses=0,daily_key=?,daily_attacks=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(season,day,userId).run();
 else if(row?.daily_key!==day)await db.prepare("UPDATE game_arena_profiles SET daily_key=?,daily_attacks=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(day,userId).run();
 return (await db.prepare("SELECT * FROM game_arena_profiles WHERE user_id=?").bind(userId).first<any>())!;
}
function publicPhoto(row:any){
 return row?.photo_key?"/api/profile/photo?key="+encodeURIComponent(row.photo_key):(row?.google_photo_url||"");
}
function cleanDefense(raw:any){
 const heroes=Array.isArray(raw?.heroes)?raw.heroes:[];
 if(heroes.length!==5)throw new SocialError("A defesa precisa ter cinco heróis.");
 const slots=new Set(["F1","F2","B1","B2","B3"]),seenSlots=new Set<string>(),seenIds=new Set<string>();
 const cleaned=heroes.map((h:any)=>{
  const slot=String(h?.slot||""),id=String(h?.id||"").slice(0,80);
  if(!slots.has(slot)||!id||seenSlots.has(slot)||seenIds.has(id))throw new SocialError("Formação defensiva inválida.");
  seenSlots.add(slot);seenIds.add(id);
  return {slot,id,
   hp:Math.round(num(h.hp,1,5000000,1000)),patk:Math.round(num(h.patk,1,500000,100)),matk:Math.round(num(h.matk,1,500000,100)),
   pdef:Math.round(num(h.pdef,0,500000,0)),mdef:Math.round(num(h.mdef,0,500000,0)),agility:Math.round(num(h.agility,1,100000,50)),
   hit:num(h.hit,.3,1,.9),crit:num(h.crit,0,.8,0),dodge:num(h.dodge,0,.6,0),block:num(h.block,0,.8,0),resistance:num(h.resistance,0,.8,0),
   energyStart:Math.round(num(h.energyStart,0,1000,400)),activeSkillLevel:Math.round(num(h.activeSkillLevel,1,100,1)),ultimateSkillLevel:Math.round(num(h.ultimateSkillLevel,1,100,1))
  };
 });
 return {heroes:cleaned,power:Math.round(num(raw?.power,0,100000000,0)),angel:String(raw?.angel||"").slice(0,80),updatedAt:Number(raw?.updatedAt||Date.now())};
}
async function profileFor(userId:string){
 const row=await getD1().prepare("SELECT username,public_name,photo_key,google_photo_url FROM user_profiles WHERE user_id=?").bind(userId).first<any>();
 return {userId,username:row?.username||"",publicName:row?.public_name||"Jogador Nerdora",photoUrl:publicPhoto(row)};
}
async function rankOf(rating:number,season:string){
 const row=await getD1().prepare("SELECT COUNT(*) c FROM game_arena_profiles WHERE season_id=? AND defense_json IS NOT NULL AND rating>?").bind(season,rating).first<any>();
 return Number(row?.c||0)+1;
}
async function leaderboard(viewerId:string,season:string){
 const sql="SELECT a.user_id,a.rating,a.wins,a.losses,a.defense_wins,a.defense_power,p.username,p.public_name,p.photo_key,p.google_photo_url FROM game_arena_profiles a LEFT JOIN user_profiles p ON p.user_id=a.user_id WHERE a.season_id=? AND a.defense_json IS NOT NULL ORDER BY a.rating DESC,a.wins DESC,a.updated_at ASC LIMIT 50";
 const rows=(await getD1().prepare(sql).bind(season).all<any>()).results;
 return rows.map((r:any)=>({userId:r.user_id,username:r.username||"",publicName:r.public_name||"Jogador Nerdora",photoUrl:publicPhoto(r),rating:r.rating,wins:r.wins,losses:r.losses,defenseWins:r.defense_wins,defensePower:r.defense_power,isSelf:r.user_id===viewerId}));
}
async function opponents(viewerId:string,me:any){
 const db=getD1(),season=seasonId();
 const sql="SELECT a.user_id,a.rating,a.wins,a.losses,a.defense_wins,a.defense_power,p.username,p.public_name,p.photo_key,p.google_photo_url, EXISTS(SELECT 1 FROM follows f1 JOIN follows f2 ON f1.follower_id=f2.following_id AND f1.following_id=f2.follower_id WHERE f1.follower_id=? AND f1.following_id=a.user_id) friend FROM game_arena_profiles a LEFT JOIN user_profiles p ON p.user_id=a.user_id WHERE a.season_id=? AND a.user_id<>? AND a.defense_json IS NOT NULL ORDER BY friend DESC,ABS(a.rating-?) ASC,RANDOM() LIMIT 8";
 const rows=(await db.prepare(sql).bind(viewerId,season,viewerId,me.rating).all<any>()).results;
 return rows.map((r:any)=>({userId:r.user_id,username:r.username||"",publicName:r.public_name||"Jogador Nerdora",photoUrl:publicPhoto(r),rating:r.rating,wins:r.wins,losses:r.losses,defenseWins:r.defense_wins,defensePower:r.defense_power,friend:!!r.friend}));
}
async function history(userId:string){
 const sql="SELECT b.*,CASE WHEN b.attacker_id=? THEN b.defender_id ELSE b.attacker_id END opponent_id, CASE WHEN b.attacker_id=? THEN b.attacker_won ELSE 1-b.attacker_won END viewer_won, CASE WHEN b.attacker_id=? THEN b.attacker_delta ELSE b.defender_delta END viewer_delta FROM game_arena_battles b WHERE (b.attacker_id=? OR b.defender_id=?) AND b.status='completed' ORDER BY b.finished_at DESC LIMIT 20";
 const rows=(await getD1().prepare(sql).bind(userId,userId,userId,userId,userId).all<any>()).results;
 const out=[] as any[];
 for(const r of rows){const p=await profileFor(r.opponent_id);out.push({battleId:r.id,opponentId:r.opponent_id,opponentName:p.publicName,opponentUsername:p.username,won:!!r.viewer_won,ratingDelta:Number(r.viewer_delta||0),finishedAt:r.finished_at||""});}
 return out;
}

export async function GET(request:Request){
 try{
  const identity=await socialIdentity(request),me=await ensurePlayer(identity.userId),url=new URL(request.url),kind=url.searchParams.get("kind")||"status",season=seasonId();
  if(kind==="leaderboard")return json({ok:true,leaderboard:await leaderboard(identity.userId,season)});
  if(kind==="opponents")return json({ok:true,opponents:await opponents(identity.userId,me)});
  if(kind==="history")return json({ok:true,history:await history(identity.userId)});
  return json({ok:true,status:{season,me:{rating:me.rating,wins:me.wins,losses:me.losses,defenseWins:me.defense_wins,defenseLosses:me.defense_losses,defensePower:me.defense_power},rank:await rankOf(me.rating,season),attacksLeft:Math.max(0,DAILY_LIMIT-Number(me.daily_attacks||0))},opponents:await opponents(identity.userId,me),leaderboard:await leaderboard(identity.userId,season),history:await history(identity.userId)});
 }catch(error){return failure(error)}
}

export async function POST(request:Request){
 try{
  const identity=await socialIdentity(request),db=getD1(),body:any=await request.json(),me=await ensurePlayer(identity.userId),season=seasonId();
  if(body?.action==="defense"){
   const defense=cleanDefense(body.defense);
   await db.prepare("UPDATE game_arena_profiles SET defense_json=?,defense_power=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(JSON.stringify(defense),defense.power,identity.userId).run();
   return json({ok:true,defensePower:defense.power});
  }
  if(body?.action==="challenge"){
   if(Number(me.daily_attacks||0)>=DAILY_LIMIT)throw new SocialError("Você já usou os 5 ataques de hoje.",409);
   const opponentId=String(body.opponentId||"");if(!opponentId||opponentId===identity.userId)throw new SocialError("Adversário inválido.");
   const target=await db.prepare("SELECT * FROM game_arena_profiles WHERE user_id=? AND season_id=? AND defense_json IS NOT NULL").bind(opponentId,season).first<any>();
   if(!target)throw new SocialError("A defesa deste jogador não está disponível.",404);
   const token=crypto.randomUUID(),id=crypto.randomUUID();
   const inc=await db.prepare("UPDATE game_arena_profiles SET daily_attacks=daily_attacks+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND daily_attacks<?").bind(identity.userId,DAILY_LIMIT).run();
   if(!inc.meta.changes)throw new SocialError("Você já usou os 5 ataques de hoje.",409);
   await db.prepare("INSERT INTO game_arena_battles(id,season_id,token,attacker_id,defender_id,attacker_rating_before,defender_rating_before,status,expires_at) VALUES(?,?,?,?,?,?,?,'pending',datetime('now','+20 minutes'))").bind(id,season,token,identity.userId,opponentId,me.rating,target.rating).run();
   const opponent=await profileFor(opponentId);
   return json({ok:true,battleId:id,token,opponent:{...opponent,rating:target.rating,defensePower:target.defense_power},defense:JSON.parse(target.defense_json),attacksLeft:DAILY_LIMIT-Number(me.daily_attacks||0)-1});
  }
  if(body?.action==="result"){
   const id=String(body.battleId||""),token=String(body.token||""),won=!!body.won;
   const battle=await db.prepare("SELECT * FROM game_arena_battles WHERE id=? AND token=? AND attacker_id=?").bind(id,token,identity.userId).first<any>();
   if(!battle)throw new SocialError("Batalha online inválida.",404);
   if(battle.status!=="pending")throw new SocialError("Esta batalha já foi concluída.",409);
   if(battle.expires_at&&new Date(battle.expires_at+"Z").getTime()<Date.now())throw new SocialError("Esta batalha expirou.",409);
   const ar=Number(battle.attacker_rating_before||1200),dr=Number(battle.defender_rating_before||1200),expected=1/(1+Math.pow(10,(dr-ar)/400));
   const raw=Math.round(24*((won?1:0)-expected)),attackerDelta=won?Math.max(12,raw):Math.min(-8,raw),defenderDelta=-attackerDelta;
   const result=await db.prepare("UPDATE game_arena_battles SET status='completed',attacker_won=?,attacker_delta=?,defender_delta=?,finished_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(won?1:0,attackerDelta,defenderDelta,id).run();
   if(!result.meta.changes)throw new SocialError("Esta batalha já foi concluída.",409);
   await db.batch([
    db.prepare("UPDATE game_arena_profiles SET rating=MAX(800,rating+?),wins=wins+?,losses=losses+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(attackerDelta,won?1:0,won?0:1,identity.userId),
    db.prepare("UPDATE game_arena_profiles SET rating=MAX(800,rating+?),defense_wins=defense_wins+?,defense_losses=defense_losses+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(defenderDelta,won?0:1,won?1:0,battle.defender_id),
   ]);
   const updated=await ensurePlayer(identity.userId),rank=await rankOf(updated.rating,season);
   return json({ok:true,won,rating:updated.rating,ratingDelta:attackerDelta,rank,wins:updated.wins,losses:updated.losses,attacksLeft:Math.max(0,DAILY_LIMIT-Number(updated.daily_attacks||0))});
  }
  throw new SocialError("Ação inválida.");
 }catch(error){return failure(error)}
}
