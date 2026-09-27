import {getD1} from "../../../../db";
import {socialIdentity,json,failure,SocialError,notify} from "../../../social-server";
import {FREE_FRAME_IDS,MISSIONS,PROFILE_FRAMES} from "../../../profile-catalog";
const parse=(s:string)=>{try{return JSON.parse(s||"[]") as string[];}catch{return [];}};
export async function POST(request:Request){try{
 const identity=await socialIdentity(request),b=await request.json() as any,db=getD1();
 await db.prepare("INSERT INTO user_profiles(user_id,owned_frames) VALUES(?,?) ON CONFLICT DO NOTHING").bind(identity.userId,JSON.stringify(FREE_FRAME_IDS)).run();
 const p=await db.prepare("SELECT * FROM user_profiles WHERE user_id=?").bind(identity.userId).first<any>();
 let owned=parse(p.owned_frames),claimed=parse(p.claimed_missions),delta=0,reason="";
 if(b.action==="purchase"){
  const frame=PROFILE_FRAMES.find(f=>f.id===b.id&&f.price>0);if(!frame)throw new SocialError("Moldura inválida.");if(owned.includes(frame.id))throw new SocialError("Você já possui esta moldura.",409);if(p.coins<frame.price)throw new SocialError("Moedas insuficientes.");owned=[...owned,frame.id];delta=-frame.price;reason=`Compra: ${frame.name}`;
 }else if(b.action==="claim"){
  const m=MISSIONS.find(m=>m.id===b.id);if(!m)throw new SocialError("Missão inválida.");if(claimed.includes(m.id))throw new SocialError("Recompensa já recebida.",409);
  const l=await db.prepare("SELECT * FROM user_lists WHERE user_id=?").bind(identity.userId).first<any>(),planned=parse(l?.planned),watching=parse(l?.watching),completed=parse(l?.completed);
  const eligible:Record<string,boolean>={bio:p.bio.trim().length>=10,"first-list":planned.length+watching.length+completed.length>=1,"first-complete":completed.length>=1,"five-complete":completed.length>=5,"ten-planned":planned.length>=10};
  if(!eligible[m.id])throw new SocialError("Complete a missão antes de resgatar.");claimed=[...claimed,m.id];delta=m.reward;reason=`Missão: ${m.name}`;
 }else throw new SocialError("Ação inválida.");
 // Compare-and-swap inside one D1 transaction prevents duplicate rewards and lost purchases.
 const results=await db.batch([
 db.prepare("UPDATE user_profiles SET coins=coins+?,owned_frames=?,claimed_missions=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND coins=? AND owned_frames=? AND claimed_missions=?").bind(delta,JSON.stringify(owned),JSON.stringify(claimed),identity.userId,p.coins,p.owned_frames,p.claimed_missions),
 db.prepare("INSERT INTO coin_ledger(user_id,delta,reason,actor_id) SELECT ?,?,?,? WHERE changes()>0").bind(identity.userId,delta,reason,identity.userId)
 ]);
 if(!results[0].meta.changes)throw new SocialError("Seu saldo mudou. Atualize o perfil e tente novamente.",409);
 return json({ok:true,coins:p.coins+delta,ownedFrames:owned,claimedMissions:claimed});
}catch(e){return failure(e);}}
