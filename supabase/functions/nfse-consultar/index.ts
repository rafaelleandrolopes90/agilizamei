import { z } from "npm:zod@3";
import { authUser, corsHeaders, focusFetch, json, mapStatus } from "../_shared/focus.ts";

const Body = z.object({ nota_id: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const u = await authUser(req);
    if (!u) return json({ error: "Não autenticado" }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);

    const { data: nota } = await u.supabase.from("notas_fiscais").select("*").eq("id", p.data.nota_id).single();
    if (!nota?.referencia_externa) return json({ error: "Nota não encontrada" }, 404);

    const r = await focusFetch(`/v2/nfsen/${nota.referencia_externa}`);
    if (!r.ok) return json({ error: r.data?.mensagem || "Falha na consulta" }, 400);
    const m = mapStatus(r.data);
    const upd = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined));
    const { data, error } = await u.supabase.from("notas_fiscais").update(upd).eq("id", nota.id).select().single();
    if (error) return json({ error: error.message }, 500);
    return json({ nota: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
