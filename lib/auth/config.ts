export function publicConfig() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const apiUrl = process.env.NEXT_PUBLIC_FORCE_API_URL;
  if (!supabaseUrl || !supabaseKey || !apiUrl) return null;
  try {
    const auth = new URL(supabaseUrl);
    const api = new URL(apiUrl);
    const local = (url: URL) =>
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      auth.protocol !== "https:" &&
      !(local(auth) && auth.protocol === "http:")
    )
      return null;
    if (api.protocol !== "https:" && !(local(api) && api.protocol === "http:"))
      return null;
    if (
      auth.username ||
      auth.password ||
      api.username ||
      api.password ||
      auth.search ||
      api.search ||
      auth.hash ||
      api.hash
    )
      return null;
    // Only publishable/legacy anon keys may be bundled. Never accept service-role JWTs.
    if (!supabaseKey.startsWith("sb_publishable_")) {
      const claims: unknown = JSON.parse(
        atob(supabaseKey.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      );
      if (
        !claims ||
        typeof claims !== "object" ||
        !("role" in claims) ||
        claims.role !== "anon"
      )
        return null;
    }
    return {
      supabaseUrl: auth.origin,
      supabaseKey,
      apiUrl: apiUrl.replace(/\/+$/, ""),
    };
  } catch {
    return null;
  }
}

