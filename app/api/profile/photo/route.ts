import {socialIdentity} from "../../../social-server";
import { env } from "cloudflare:workers";
import { getD1 } from "../../../../db";
import { requireFirebaseIdentity } from "../../../firebase-server";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!/^profiles\/[\w-]+\/[\w-]+\.(jpg|png|webp)$/.test(key))
    return new Response("Imagem inválida", { status: 400 });
  const object = await env.MEDIA?.get(key);
  if (!object) return new Response("Imagem não encontrada", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType || "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function POST(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const form = await request.formData();
    const file = form.get("photo");
    if (!(file instanceof File))
      return Response.json({ error: "Escolha uma imagem." }, { status: 400 });
    const extension = allowedTypes[file.type];
    if (!extension)
      return Response.json({ error: "Use uma imagem JPG, PNG ou WebP." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024)
      return Response.json({ error: "A imagem deve ter no máximo 5 MB." }, { status: 400 });
    if (!env.MEDIA) throw new Error("storage unavailable");
    const db = getD1();
    const kind = form.get("kind") === "cover" ? "cover" : "photo";
    const column = kind === "cover" ? "cover_key" : "photo_key";
    const previous = await db.prepare(`SELECT ${column} AS storage_key FROM user_profiles WHERE user_id = ?`)
      .bind(identity.userId)
      .first<{ storage_key: string | null }>();
    const key = `profiles/${identity.userId}/${crypto.randomUUID()}.${extension}`;
    await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    await db.prepare(
      `INSERT INTO user_profiles (user_id, ${column}, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id) DO UPDATE SET ${column} = excluded.${column}, updated_at = CURRENT_TIMESTAMP`,
    ).bind(identity.userId, key).run();
    if (previous?.storage_key) await env.MEDIA.delete(previous.storage_key).catch(() => {});
    return Response.json({ ok: true, kind, url: `/api/profile/photo?key=${encodeURIComponent(key)}` });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "unauthorized";
    return Response.json(
      { error: unauthorized ? "Sessão inválida" : "Não foi possível salvar a foto." },
      { status: unauthorized ? 401 : 503 },
    );
  }
}
