import { adminClient, corsHeaders, json, mapStatus } from "../_shared/focus.ts";

// Gatilho da Focus NFe. Configure lá o cabeçalho "Authorization" com o valor de FOCUS_NFE_WEBHOOK_SECRET.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const secret = Deno.env.get("FOCUS_NFE_WEBHOOK_SECRET");
  if (!secret || req.headers.get("Authorization") !== secret) return json({ error: "Unauthorized" }, 401);
  try {
    const d = await req.json();
    const ref = typeof d?.ref === "string" ? d.ref : null;
    if (!ref || !/^tm-[\w-]{1,80}$/.test(ref)) return json({ error: "ref inválida" }, 400);
    const m = mapStatus(d);
    const upd = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined));
    await adminClient().from("notas_fiscais").update(upd).eq("referencia_externa", ref);
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
