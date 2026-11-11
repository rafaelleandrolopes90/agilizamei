import { supabase } from "@/integrations/supabase/client";

/** Chama uma Edge Function e devolve a mensagem de erro em português, quando houver. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function chamarFuncao(fn: string, body?: unknown): Promise<any> {
  const { data, error } = await supabase.functions.invoke(fn, { body: body ?? {} });
  if (error || data?.error) {
    let msg = typeof data?.error === "string" ? data.error : "";
    if (!msg && error && "context" in error) {
      try { msg = (await (error as { context: Response }).context.json())?.error; } catch { /* ignore */ }
    }
    throw new Error(typeof msg === "string" && msg ? msg : "Não foi possível concluir. Tente novamente.");
  }
  return data;
}
