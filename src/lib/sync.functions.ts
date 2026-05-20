import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SYNC_CODE = "qwerty2026";

export const pullSync = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabaseAdmin
    .from("sync_snapshots")
    .select("data, updated_at")
    .eq("code", SYNC_CODE)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { json: null as string | null, updatedAt: null as string | null };
  return {
    json: JSON.stringify(data.data),
    updatedAt: data.updated_at as string,
  };
});

export const pushSync = createServerFn({ method: "POST" })
  .inputValidator((input: { json: string }) =>
    z.object({ json: z.string().min(2).max(2_000_000) }).parse(input),
  )
  .handler(async ({ data }) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(data.json);
    } catch {
      throw new Error("Invalid JSON payload");
    }
    const updatedAt = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("sync_snapshots")
      .upsert(
        { code: SYNC_CODE, data: parsed as never, updated_at: updatedAt },
        { onConflict: "code" },
      );
    if (error) throw new Error(error.message);
    return { ok: true, updatedAt };
  });
