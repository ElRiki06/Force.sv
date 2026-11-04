import { readFileSync, readdirSync, statSync } from "node:fs";
import { isIP } from "node:net";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectUrl = "https://nnhfynhgyikaimconqwr.supabase.co";

// This is a release guard, not a substitute for DNS/TLS and public smoke checks.
export function validateEnvironment(env) {
  const errors = [];
  if (env.NEXT_PUBLIC_SUPABASE_URL !== projectUrl) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL must identify the reviewed project.");
  }
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  if (!publicKey && key.split(".").length === 3) {
    try {
      publicKey = JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role === "anon";
    } catch { /* Malformed keys fail closed without printing their contents. */ }
  }
  if (!publicKey) errors.push("Use a publishable or legacy anon key; secret/service-role keys are forbidden.");
  try {
    const raw = env.NEXT_PUBLIC_FORCE_API_URL;
    const api = new URL(raw);
    const host = api.hostname.toLowerCase();
    if (api.protocol !== "https:" || api.username || api.password || api.search || api.hash
      || api.pathname !== "/api/v1" || api.port || raw !== `${api.origin}/api/v1`
      || !host.includes(".") || isIP(host) || host.startsWith("[")
      || /(?:^|\.)example\.(?:com|net|org)$/.test(host)
      || /(?:^|\.)(?:localhost|local|internal|invalid|test|example)$/.test(host)) {
      throw new Error("Invalid API URL");
    }
  } catch {
    errors.push("NEXT_PUBLIC_FORCE_API_URL must be an exact public HTTPS domain ending in /api/v1, without a port or credentials.");
  }
  if (env.FORCE_TEST_BUILD_DIR) errors.push("FORCE_TEST_BUILD_DIR must be absent for a release.");
  return errors;
}

export function validateExport(directory, apiUrl) {
  const errors = [];
  for (const name of ["index.html", "404.html", "catalogo/index.html", "cuenta/callback/index.html", "_headers"]) {
    try {
      if (!statSync(join(directory, name)).isFile()) throw new Error("Not a file");
    } catch { errors.push(`Missing required export file: ${name}`); }
  }
  let apiFound = false;
  let projectFound = false;
  let inertSdkDefaults = 0;
  let htmlFiles = 0;
  let files = 0;
  function scan(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isSymbolicLink()) { errors.push("Symlinks are forbidden in a release export."); continue; }
      if (entry.isDirectory()) { scan(file); continue; }
      files++;
      if (entry.name.endsWith(".html")) htmlFiles++;
      if (entry.name.startsWith(".env") || /\.(?:pem|crt|key|p12|pfx|map)$/i.test(entry.name)) {
        errors.push("Environment files, certificates, private keys and source maps must not ship in this export.");
      }
      if (!/\.(?:js|json|html|txt|css)$/i.test(entry.name)) continue;
      const text = readFileSync(file, "utf8");
      apiFound ||= text.includes(apiUrl);
      projectFound ||= text.includes(projectUrl);
      // Audited auth-js default, overridden by createClient(config.supabaseUrl,...).
      // Match only this exact minified defaults object from the locked SDK.
      const sdkDefault = 'url:"http://localhost:9999",storageKey:"supabase.auth.token",autoRefreshToken:!0,persistSession:!0,detectSessionInUrl:!0,headers:';
      const inspected = entry.name.endsWith(".js") ? text.replaceAll(sdkDefault, () => {
        inertSdkDefaults++;
        return "AUDITED_AUTH_JS_DEFAULTS:";
      }) : text;
      // Check URL literals, including escaped slashes in serialized payloads.
      if (/https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])(?=[:/"'\s\\]|$)/i.test(inspected.replaceAll("\\/", "/"))) {
        errors.push("A local endpoint remains embedded in the export.");
      }
      if (/sb_secret_[A-Za-z0-9_-]+|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/.test(text)) {
        errors.push("A secret pattern was detected; contents suppressed.");
      }
      for (const match of text.matchAll(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)) {
        try {
          if (JSON.parse(Buffer.from(match[0].split(".")[1], "base64url"))?.role === "service_role") {
            errors.push("A privileged JWT was detected; contents suppressed.");
          }
        } catch { /* Non-JWT text is not treated as a decoded credential. */ }
      }
    }
  }
  try { scan(directory); } catch { errors.push("The export directory could not be fully inspected."); }
  if (!apiFound) errors.push("The expected public API URL is absent from the export.");
  if (!projectFound) errors.push("The reviewed Supabase project URL is absent from the export.");
  return { errors: [...new Set(errors)], files, htmlFiles, inertSdkDefaults };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  const errors = validateEnvironment(process.env);
  if (process.platform !== "linux") errors.push("Release verification requires Linux; use Docker or Pages build.");
  if (mode !== "--env" && mode !== "--export") errors.push("Use --env or --export [directory].");
  if (!errors.length && mode === "--export") {
    const result = validateExport(resolve(process.argv[3] ?? "out"), process.env.NEXT_PUBLIC_FORCE_API_URL);
    errors.push(...result.errors);
    if (!errors.length) console.log(`Production export guard PASS: ${result.files} files, ${result.htmlFiles} HTML; ${result.inertSdkDefaults} audited inert SDK defaults.`);
  }
  if (errors.length) {
    for (const error of errors) console.error(`Production guard: ${error}`);
    process.exitCode = 1;
  } else if (mode === "--env") console.log("Production environment guard PASS (values suppressed).");
}
