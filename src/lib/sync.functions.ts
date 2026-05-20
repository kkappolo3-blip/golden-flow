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
  return data
    ? { data: data.data as unknown, updatedAt: data.updated_at as string }
    : null;
});

export const pushSync = createServerFn({ method: "POST" })
  .inputValidator((input: { data: unknown }) =>
    z.object({ data: z.unknown() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("sync_snapshots")
      .upsert(
        { code: SYNC_CODE, data: data.data as object, updated_at: new Date().toISOString() },
        { onConflict: "code" },
      );
    if (error) throw new Error(error.message);
    return { ok: true, updatedAt: new Date().toISOString() };
  });
