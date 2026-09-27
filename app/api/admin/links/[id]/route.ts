import {isAdmin} from "../../../../admin-auth";
import { getD1 } from "../../../../../db";
import { getChatGPTUser } from "../../../../chatgpt-auth";

const ADMIN_EMAIL = "pereiradanielc54@gmail.com";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getChatGPTUser();
  if (!user || !await isAdmin(user)) {
    return Response.json({ error: "Acesso negado" }, { status: 403 });
  }
  const origin=request.headers.get("origin");if(origin&&origin!==new URL(request.url).origin)return new Response("Origem inválida",{status:403});
  const { id } = await context.params;
  const numericId = Number(id);
  const form = await request.formData();
  const action = form.get("action") === "approve" ? "approved" : "rejected";
  if (!Number.isInteger(numericId) || numericId < 1) {
    return Response.json({ error: "Solicitação inválida" }, { status: 400 });
  }
  await getD1()
    .prepare(
      "UPDATE streaming_link_submissions SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'",
    )
    .bind(action, numericId)
    .run();
  return Response.redirect(new URL("/admin", request.url), 303);
}
