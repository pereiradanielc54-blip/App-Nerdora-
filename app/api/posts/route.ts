import {getD1,getMediaBucket} from "../../../db";
import {socialIdentity,viewer,visibleSQL,visibleArgs,json,failure,SocialError,limit,mentions,notify,getPost} from "../../social-server";
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
export async function GET(request:Request){try{
 const who=await viewer(request),url=new URL(request.url),mode=url.searchParams.get("feed")||"foryou",author=url.searchParams.get("author"),id=Number(url.searchParams.get("post")),before=Number(url.searchParams.get("before"))||2147483647,db=getD1();
 const animeSource=clean(url.searchParams.get("animeSource"),30),animeId=clean(url.searchParams.get("animeId"),80),related=!!(animeSource&&animeId),sort=url.searchParams.get("sort")==="popular"?"popular":"recent";
 let filter="",args:any[]=[];
 if(id){filter+=" AND s.id=?";args.push(id);}
 if(author){filter+=" AND p.username=?";args.push(author);}
 if(mode==="following"){filter+=" AND (s.author_id=? OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=s.author_id) OR EXISTS(SELECT 1 FROM post_reactions r JOIN follows f ON f.following_id=r.user_id WHERE r.post_id=s.id AND r.kind='repost' AND f.follower_id=?))";args.push(who,who,who);}
 if(mode==="saved"){filter+=" AND EXISTS(SELECT 1 FROM post_reactions r WHERE r.post_id=s.id AND r.user_id=? AND r.kind='save')";args.push(who);}
 if(related){filter+=" AND s.kind='post' AND (EXISTS(SELECT 1 FROM post_anime pa WHERE pa.post_id=s.id AND pa.anime_source=? AND pa.anime_id=?) OR (s.anime_source=? AND s.anime_id=?))";args.push(animeSource,animeId,animeSource,animeId);}
 let stats={posts:0,authors:0};
 if(related){const summary=await db.prepare(`SELECT count(*) posts,count(DISTINCT s.author_id) authors FROM social_posts s WHERE ${visibleSQL} ${filter}`).bind(...visibleArgs(who),...args).first<any>();stats={posts:Number(summary?.posts||0),authors:Number(summary?.authors||0)};if(url.searchParams.get("statsOnly")==="1")return json({posts:[],stats,nextCursor:null});}
 const rows=await db.prepare(`SELECT s.*,p.username,p.public_name,p.photo_key,p.google_photo_url,p.equipped_frame,p.equipped_theme,u.display_name,
 (SELECT count(*) FROM post_reactions r WHERE r.post_id=s.id AND r.kind='like') likes,
 (SELECT count(*) FROM comments c WHERE c.post_id=s.id AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.target_id=c.user_id) OR (b.target_id=? AND b.user_id=c.user_id))) comments,
 EXISTS(SELECT 1 FROM post_reactions r WHERE r.post_id=s.id AND r.user_id=? AND r.kind='like') liked,
 EXISTS(SELECT 1 FROM post_reactions r WHERE r.post_id=s.id AND r.user_id=? AND r.kind='save') saved,
 EXISTS(SELECT 1 FROM post_reactions r WHERE r.post_id=s.id AND r.user_id=? AND r.kind='repost') reposted
 FROM social_posts s JOIN users u ON u.id=s.author_id LEFT JOIN user_profiles p ON p.user_id=s.author_id
 WHERE s.id<? AND ${visibleSQL} ${filter} ORDER BY ${author?"s.pinned DESC,":""}${related&&sort==="popular"?"(likes + comments * 2) DESC,":""} s.created_at DESC,s.id DESC LIMIT 40`).bind(who,who,who,who,who,before,...visibleArgs(who),...args).all<any>();
 let list=rows.results;
 if(mode==="foryou"&&!id&&!author&&who){const l=await db.prepare("SELECT planned,watching,completed FROM user_lists WHERE user_id=?").bind(who).first<any>();const interests=new Set(l?[...JSON.parse(l.planned),...JSON.parse(l.watching),...JSON.parse(l.completed)]:[]);list=[...list].sort((a,b)=>Number(interests.has(b.anime_title))-Number(interests.has(a.anime_title)));}
 return json({posts:list.map(r=>({id:r.id,authorId:r.author_id,kind:r.kind,content:r.content,animeId:r.anime_id,animeSource:r.media_item_key?r.anime_source:"unknown",animeTitle:r.anime_title,animeCover:r.anime_cover,mediaUrl:r.media_key?`/api/posts/media?key=${encodeURIComponent(r.media_key)}&v=2`:null,mediaType:r.media_type,expiresAt:r.expires_at,createdAt:r.created_at,username:r.username||"",publicName:r.public_name||r.display_name||"Otaku",equippedFrame:r.equipped_frame||"inicio",equippedTheme:r.equipped_theme||"inicio-theme",postType:r.post_type,pollOptions:JSON.parse(r.poll_options),reviewRating:r.review_rating,photoUrl:r.photo_key?`/api/profile/photo?key=${encodeURIComponent(r.photo_key)}`:r.google_photo_url||"",likes:r.likes,comments:r.comments,liked:!!r.liked,saved:!!r.saved,reposted:!!r.reposted,pinned:!!r.pinned,visibility:r.visibility,spoiler:!!r.spoiler,mine:r.author_id===who})),stats,nextCursor:rows.results.length===40&&sort==="recent"?Math.min(...rows.results.map(r=>r.id)):null});
}catch(e){return failure(e);}}
export async function POST(request:Request){let uploaded:string|null=null;try{
 const i=await socialIdentity(request);await limit(i.userId,"publish",5);
 if(Number(request.headers.get("content-length"))>42*1024*1024)throw new SocialError("Arquivo muito grande",413);
 const form=await request.formData(),db=getD1(),kind=form.get("kind")==="status"?"status":"post",content=clean(form.get("content"),1000),file=form.get("media");
 if(!content&&!(file instanceof File&&file.size))throw new SocialError("Escreva algo ou escolha uma mídia.");
 const postType=["poll","review"].includes(String(form.get("postType")))?String(form.get("postType")):"text";
 const pollOptions=postType==="poll"?String(form.get("pollOptions")||"").split("\n").map(s=>s.trim().slice(0,120)).filter(Boolean).slice(0,4):[];
 const reviewRating=postType==="review"?Number(form.get("reviewRating")):null;
 if(postType==="poll"&&(pollOptions.length<2||new Set(pollOptions).size!==pollOptions.length))throw new SocialError("Informe de 2 a 4 opções diferentes para a enquete.");
 if(postType==="review"&&(!clean(form.get("animeId"),80)||!Number.isInteger(reviewRating)||reviewRating!<1||reviewRating!>10))throw new SocialError("Vincule um anime e dê uma nota de 1 a 10.");
 const requestedVisibility=["public","followers","friends","private"].includes(String(form.get("visibility")))?String(form.get("visibility")):"followers";
 // Status é uma conversa temporária entre amigos (seguimento mútuo), mesmo que
 // um cliente antigo tente enviar outra audiência. Publicações comuns começam
 // disponíveis para seguidores — o que também inclui os amigos.
 const visibility=kind==="status"?"friends":requestedVisibility;
 let mediaType:string|null=null;
 if(file instanceof File&&file.size){
 const extensions:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};
 if(!extensions[file.type])throw new SocialError("Formato não permitido.");
 if(file.size>(file.type.startsWith("video/")?40:10)*1024*1024)throw new SocialError("Limite: imagens 10 MB; vídeos 40 MB.");
 const bytes=await file.arrayBuffer(),h=new Uint8Array(bytes.slice(0,16)),s=String.fromCharCode(...h);
 const valid=file.type==="image/jpeg"?h[0]===255&&h[1]===216:file.type==="image/png"?h[0]===137&&s.slice(1,4)==="PNG":file.type==="image/gif"?s.startsWith("GIF8"):file.type==="image/webp"?s.startsWith("RIFF")&&s.slice(8,12)==="WEBP":file.type==="video/webm"?h[0]===26&&h[1]===69&&h[2]===223&&h[3]===163:s.slice(4,8)==="ftyp";
 if(!valid)throw new SocialError("O arquivo não corresponde ao formato informado.");
 uploaded=`social/${i.userId}/${crypto.randomUUID()}.${extensions[file.type]}`;mediaType=file.type;await getMediaBucket().put(uploaded,bytes,{httpMetadata:{contentType:file.type}});
 }
 const expires=kind==="status"?new Date(Date.now()+86400000).toISOString().replace("T"," ").slice(0,19):null;
 await db.prepare(`INSERT INTO users(id,email,display_name) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen_at=CURRENT_TIMESTAMP`).bind(i.userId,i.email,i.displayName).run();
 const source=["anilist","jikan","kitsu","nerdora"].includes(String(form.get("animeSource")))?String(form.get("animeSource")):"anilist",externalId=clean(form.get("animeId"),80),mediaKey=externalId?`anime:${source}:${externalId}`:null;
 if(mediaKey)await db.prepare("INSERT INTO media_items(key,type,provider,external_id,title,cover) VALUES(?,'anime',?,?,?,?) ON CONFLICT(key) DO NOTHING").bind(mediaKey,source,externalId,clean(form.get("animeTitle"),180),clean(form.get("animeCover"),800)).run();
 const spoiler=kind==="post"&&form.get("spoiler")==="true"?1:0;
 const result=await db.prepare(`INSERT INTO social_posts(author_id,kind,content,anime_id,anime_title,anime_cover,anime_source,media_key,media_type,expires_at,visibility,post_type,poll_options,review_rating,media_item_key,spoiler) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(i.userId,kind,content,clean(form.get("animeId"),80)||null,clean(form.get("animeTitle"),180)||null,clean(form.get("animeCover"),800)||null,["anilist","jikan","kitsu","nerdora"].includes(String(form.get("animeSource")))?String(form.get("animeSource")):"anilist",uploaded,mediaType,expires,visibility,postType,JSON.stringify(pollOptions),reviewRating,mediaKey,spoiler).run();
 uploaded=null;const postId=Number(result.meta.last_row_id);
 if(mediaKey)await db.prepare("INSERT OR IGNORE INTO post_anime(post_id,media_item_key,anime_source,anime_id) VALUES(?,?,?,?)").bind(postId,mediaKey,source,externalId).run();
 try{await mentions(content,i.userId,postId);
 await db.prepare(`INSERT INTO notifications(user_id,actor_id,type,title,message,reference_id)
 SELECT f.follower_id,?,?,?,?,? FROM follows f
 WHERE f.following_id=? AND f.follower_id!=? AND ?!='private'
 AND (?!='friends' OR EXISTS(SELECT 1 FROM follows r WHERE r.follower_id=? AND r.following_id=f.follower_id))
 AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.target_id=f.follower_id) OR (b.target_id=? AND b.user_id=f.follower_id))
 AND NOT EXISTS(SELECT 1 FROM social_settings st WHERE st.user_id=f.follower_id AND (st.notifications_enabled=0 OR st.suspended=1))`)
 .bind(i.userId,kind,kind==="status"?"Novo status":"Nova publicação",`${i.displayName} compartilhou uma novidade.`,String(postId),i.userId,i.userId,visibility,visibility,i.userId,i.userId,i.userId).run();
 }catch(e){console.error("notification delivery",e);}

 return json({ok:true,id:postId,kind,expiresAt:expires});
}catch(e){if(uploaded)await getMediaBucket().delete(uploaded).catch(()=>{});return failure(e);}}
