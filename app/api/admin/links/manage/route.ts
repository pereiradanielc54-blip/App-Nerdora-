import {adminOptions,adminResponse} from '../../../../admin-cors';
import {getD1} from "../../../../../db";
import {requireAdminRequest} from "../../../../admin-auth";
import {json,failure,SocialError} from "../../../../social-server";
async function handlePOST(request:Request){try{const admin=await requireAdminRequest(request),b=await request.json() as any,db=getD1(),reason=String(b.reason||'').trim().slice(0,500);if(reason.length<3)throw new SocialError('Informe o motivo.');
 const current=b.id?await db.prepare('SELECT * FROM streaming_link_submissions WHERE id=?').bind(Number(b.id)).first<any>():null;if(b.id&&!current)throw new SocialError('Link não encontrado.',404);
 const animeKey=String(b.animeKey||current?.anime_key||'').trim().slice(0,120),title=String(b.animeTitle||current?.anime_title||'').trim().slice(0,180),platform=String(b.platform||current?.platform||'').trim().slice(0,60);let link:string;
 try{const u=new URL(b.url||current?.url||'');if(u.protocol!=='https:')throw Error();link=u.href;}catch{throw new SocialError('Informe um endereço HTTPS válido.');}
 const status=['approved','rejected','pending'].includes(b.status)?b.status:'approved';if(!animeKey||!title||!platform)throw new SocialError('Informe a obra e a plataforma.');
 const statements:D1PreparedStatement[]=[];
 if(current)statements.push(db.prepare('UPDATE streaming_link_submissions SET anime_key=?,anime_title=?,platform=?,url=?,status=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?').bind(animeKey,title,platform,link,status,current.id));
 else statements.push(db.prepare('INSERT INTO streaming_link_submissions(anime_key,anime_title,platform,url,status,submitted_by,reviewed_at) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP)').bind(animeKey,title,platform,link,status,admin.userId));
 if(status==='rejected')statements.push(db.prepare('INSERT OR IGNORE INTO blocked_streaming_links(anime_key,url) VALUES(?,?)').bind(animeKey,link));
 else if(status==='approved')statements.push(db.prepare('DELETE FROM blocked_streaming_links WHERE anime_key=? AND url=?').bind(animeKey,link));
 if(current&&current.url!==link)statements.push(db.prepare('INSERT OR IGNORE INTO blocked_streaming_links(anime_key,url) VALUES(?,?)').bind(current.anime_key,current.url));
 statements.push(db.prepare('INSERT INTO admin_audit(actor_id,action,target_id,reason) VALUES(?,?,?,?)').bind(admin.userId,'link-'+status,current?String(current.id):animeKey,reason));await db.batch(statements);return json({ok:true});
}catch(e){return failure(e);}}

export const OPTIONS=adminOptions;
export async function POST(request:Request){return adminResponse(request,handlePOST);}
