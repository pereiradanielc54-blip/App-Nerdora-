import {adminOptions,adminResponse} from '../../../admin-cors';
import {getD1} from "../../../../db";
import {requireAdminRequest} from "../../../admin-auth";
import {json,failure} from "../../../social-server";
async function handleGET(request:Request){try{const admin=await requireAdminRequest(request),db=getD1(),url=new URL(request.url),section=url.searchParams.get('section')||'dashboard',q=(url.searchParams.get('q')||'').trim().replace(/^@/,'').slice(0,100),page=Math.max(0,Math.min(10000,Number(url.searchParams.get('page'))||0));
 if(section==='users'){
 const rows=await db.prepare(`SELECT u.id,u.email,u.display_name,u.first_seen_at,u.last_seen_at,p.username,p.public_name,p.coins,p.owned_frames,p.equipped_frame,COALESCE(s.suspended,0) suspended FROM users u JOIN user_profiles p ON p.user_id=u.id LEFT JOIN social_settings s ON s.user_id=u.id WHERE (?='' OR lower(u.email) LIKE ? OR lower(p.username) LIKE ? OR lower(p.public_name) LIKE ? OR u.id=?) ORDER BY u.last_seen_at DESC LIMIT 31 OFFSET ?`).bind(q,...Array(3).fill(`%${q.toLowerCase()}%`),q,page*30).all<any>();
 return json({users:rows.results.slice(0,30),hasMore:rows.results.length>30});}
 if(section==='links'){const rows=await db.prepare("SELECT * FROM streaming_link_submissions WHERE (?='' OR lower(anime_title) LIKE ? OR lower(platform) LIKE ?) ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END,id DESC LIMIT 51 OFFSET ?").bind(q,`%${q.toLowerCase()}%`,`%${q.toLowerCase()}%`,page*50).all();return json({links:rows.results.slice(0,50),hasMore:rows.results.length>50});}
 if(section==='reports'){const rows=await db.prepare("SELECT r.*,p.username,s.content FROM reports r LEFT JOIN user_profiles p ON p.user_id=r.user_id LEFT JOIN social_posts s ON r.target_type='post' AND CAST(s.id AS TEXT)=r.target_id ORDER BY CASE WHEN r.status='pending' THEN 0 ELSE 1 END,r.id DESC LIMIT 51 OFFSET ?").bind(page*50).all();return json({reports:rows.results.slice(0,50),hasMore:rows.results.length>50});}
 if(section==='audit'){const rows=await db.prepare('SELECT * FROM admin_audit ORDER BY id DESC LIMIT 51 OFFSET ?').bind(page*50).all();return json({audit:rows.results.slice(0,50),hasMore:rows.results.length>50});}
 if(section==='ledger'){const rows=await db.prepare('SELECT * FROM coin_ledger WHERE user_id=? ORDER BY id DESC LIMIT 100').bind(url.searchParams.get('userId')||'').all();return json({ledger:rows.results});}
 const counts=await db.prepare(`SELECT
 (SELECT count(DISTINCT lower(u.email)) FROM users u JOIN user_profiles p ON p.user_id=u.id) users,
 (SELECT count(DISTINCT lower(u.email)) FROM users u JOIN user_profiles p ON p.user_id=u.id WHERE u.last_seen_at>datetime('now','-7 days')) active_users,
 (SELECT count(DISTINCT visitor_id) FROM activity_events) visitors,
 (SELECT count(*) FROM social_posts WHERE kind='post' AND hidden=0) posts,
 (SELECT count(*) FROM catalog_entries WHERE status='published') catalog,
 (SELECT count(*) FROM streaming_link_submissions WHERE status='pending') pending_links,
 (SELECT count(*) FROM reports WHERE status='pending') reports`).first();
 const recent=await db.prepare('SELECT p.username,p.public_name,u.first_seen_at FROM users u JOIN user_profiles p ON p.user_id=u.id ORDER BY u.first_seen_at DESC LIMIT 8').all();
 return json({admin:{name:admin.displayName,email:admin.email},counts,recent:recent.results});
}catch(e){return failure(e);}}

export const OPTIONS=adminOptions;
export async function GET(request:Request){return adminResponse(request,handleGET);}
