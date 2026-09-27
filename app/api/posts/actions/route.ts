import {getD1,getMediaBucket} from "../../../../db";
import {socialIdentity,viewer,getPost,json,failure,SocialError,limit,mentions,notify} from "../../../social-server";
export async function GET(request:Request){try{
 const who=await viewer(request),id=Number(new URL(request.url).searchParams.get("id"));await getPost(id,who);
 const rows=await getD1().prepare(`SELECT c.*,p.username,p.public_name FROM comments c LEFT JOIN user_profiles p ON p.user_id=c.user_id WHERE c.post_id=? AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.target_id=c.user_id) OR (b.target_id=? AND b.user_id=c.user_id)) ORDER BY c.created_at,c.id LIMIT 200`).bind(id,who,who).all<any>();
 const votes=await getD1().prepare("SELECT option,count(*) total FROM poll_votes WHERE post_id=? GROUP BY option").bind(id).all();
 const mine=await getD1().prepare("SELECT option FROM poll_votes WHERE post_id=? AND user_id=?").bind(id,who).first<any>();
 return json({votes:votes.results,myVote:mine?.option??null,comments:rows.results.map(r=>({...r,mine:r.user_id===who}))});
}catch(e){return failure(e);}}
export async function POST(request:Request){try{
 const i=await socialIdentity(request);await limit(i.userId,"interaction");const b=await request.json() as any,db=getD1(),p=await getPost(Number(b.id),i.userId),action=String(b.action);
 if(["like","save","repost"].includes(action)){
  if(action==="repost"&&p.visibility!=="public")throw new SocialError("Somente publicações públicas podem ser republicadas.");
  if(b.enabled)await db.prepare("INSERT OR IGNORE INTO post_reactions(post_id,user_id,kind) VALUES(?,?,?)").bind(p.id,i.userId,action).run();
  else await db.prepare("DELETE FROM post_reactions WHERE post_id=? AND user_id=? AND kind=?").bind(p.id,i.userId,action).run();
  if(b.enabled&&action!=="save")await notify(p.author_id,i.userId,action,action==="like"?"Nova curtida":"Nova republicação",`${i.displayName} ${action==="like"?"curtiu":"republicou"} sua publicação.`,String(p.id));
 }else if(action==="vote"){
  const options=JSON.parse(p.poll_options),option=Number(b.option);if(p.post_type!=="poll"||!Number.isInteger(option)||option<0||option>=options.length)throw new SocialError("Opção inválida.");
  await db.prepare("INSERT INTO poll_votes(post_id,user_id,option) VALUES(?,?,?) ON CONFLICT(post_id,user_id) DO UPDATE SET option=excluded.option").bind(p.id,i.userId,option).run();
 }else if(action==="comment"){
  const content=String(b.content||"").trim().slice(0,1000);if(!content)throw new SocialError("Escreva seu comentário.");
  let parent:any=null;if(b.parentId){parent=await db.prepare("SELECT * FROM comments WHERE id=? AND post_id=?").bind(Number(b.parentId),p.id).first();if(!parent)throw new SocialError("Resposta inválida.");}
  await db.prepare("INSERT INTO comments(post_id,user_id,content,parent_id) VALUES(?,?,?,?)").bind(p.id,i.userId,content,parent?.id||null).run();
  await notify(p.author_id,i.userId,"comment","Novo comentário",`${i.displayName} comentou sua publicação.`,String(p.id));
  if(parent)await notify(parent.user_id,i.userId,"comment","Nova resposta",`${i.displayName} respondeu seu comentário.`,String(p.id));await mentions(content,i.userId,p.id);
 }else if(action==="delete-comment"){
  await db.prepare("DELETE FROM comments WHERE id=? AND post_id=? AND (user_id=? OR ?=?)").bind(Number(b.commentId),p.id,i.userId,p.author_id,i.userId).run();
 }else if(["delete","pin","edit"].includes(action)){
  if(p.author_id!==i.userId)throw new SocialError("Esta publicação não pertence a você.",403);
  if(action==="delete"){
   await db.batch([db.prepare("DELETE FROM post_anime WHERE post_id=?").bind(p.id),db.prepare("DELETE FROM social_posts WHERE id=? AND author_id=?").bind(p.id,i.userId),db.prepare("DELETE FROM comments WHERE post_id=?").bind(p.id),db.prepare("DELETE FROM post_reactions WHERE post_id=?").bind(p.id),db.prepare("DELETE FROM poll_votes WHERE post_id=?").bind(p.id)]);
   if(p.media_key)await getMediaBucket().delete(p.media_key);
  }else if(action==="pin")await db.batch([db.prepare("UPDATE social_posts SET pinned=0 WHERE author_id=?").bind(i.userId),db.prepare("UPDATE social_posts SET pinned=? WHERE id=?").bind(b.enabled?1:0,p.id)]);
  else {const content=String(b.content||"").trim().slice(0,1000);if(!content&&!p.media_key)throw new SocialError("A publicação não pode ficar vazia.");await db.prepare("UPDATE social_posts SET content=? WHERE id=?").bind(content,p.id).run();await mentions(content,i.userId,p.id);}
 }else throw new SocialError("Ação inválida.");
 return json({ok:true});
}catch(e){return failure(e);}}
