import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SYNC_CODE = "qwerty2026";

type SyncPayload = { data: Record<string, unknown>; updatedAt: string } | null;

export const pullSync = createServerFn({ method: "GET" }).handler(async (): Promise<SyncPayload> => {
  const { data, error } = await supabaseAdmin
    .from("sync_snapshots")
    .select("data, updated_at")
    .eq("code", SYNC_CODE)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { data: data.data as Record<string, unknown>, updatedAt: data.updated_at as string };
});

export const pushSync = createServerFn({ method: "POST" })
  .inputValidator((input: { data: Record<string, unknown> }) =>
    z.object({ data: z.record(z.string(), z.unknown()) }).parse(input),
  )
  .handler(async ({ data }) => {
    const updatedAt = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("sync_snapshots")
      .upsert(
        { code: SYNC_CODE, data: data.data as never, updated_at: updatedAt },
        { onConflict: "code" },
      );
    if (error) throw new Error(error.message);
    return { ok: true, updatedAt };
  });
