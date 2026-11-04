import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicConfig } from "./config";

let client: SupabaseClient | undefined;
export const AUTH_STORAGE_KEY = "force-studio-auth";
export function authClient() {
  const config = publicConfig();
  if (!config || typeof window === "undefined") return null;
  client ??= createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      storageKey: AUTH_STORAGE_KEY, persistSession: true, autoRefreshToken: true,
      flowType: "implicit",
      detectSessionInUrl: (url,params) => ["/cuenta/callback/", "/cuenta/restablecer-contrasena/"].includes(`${url.pathname.replace(/\/$/, "")}/`) && !!(params.access_token || params.error_description),
    },
  });
  return client;
}
