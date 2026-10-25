import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { studioConfig } from "./config";

let client: SupabaseClient | undefined;
export function studioSupabase() {
  const config = studioConfig();
  if (!config || typeof window === "undefined") return null;
  client ??= createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: "force-studio-auth",
    },
  });
  return client;
}
