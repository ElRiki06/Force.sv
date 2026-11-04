import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { validateEnvironment, validateExport } from "./verify-production-export.mjs";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://nnhfynhgyikaimconqwr.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_guard_fixture",
  NEXT_PUBLIC_FORCE_API_URL: "https://api.force-fixture.dev/api/v1",
};

test("accepts public HTTPS configuration; does not contact the network", () => {
  assert.deepEqual(validateEnvironment(env), []);
});
for (const url of [
  "http://api.force-fixture.dev/api/v1", "https://localhost/api/v1",
  "https://127.0.0.1/api/v1", "https://192.168.1.1/api/v1", "https://[::1]/api/v1",
  "https://api.internal/api/v1", "https://api.example.com/api/v1",
  "https://api.force-fixture.dev:8443/api/v1", "https://user:pass@api.force-fixture.dev/api/v1",
  "https://api.force-fixture.dev/api/v1/", "https://api.force-fixture.dev/api/v1?secret=x",
  "https://api.force-fixture.dev/api/v1#fragment", "https://api.force-fixture.dev/wrong", "",
]) {
  test(`rejects an unsuitable API URL: ${url}`, () => {
    assert.notDeepEqual(validateEnvironment({ ...env, NEXT_PUBLIC_FORCE_API_URL: url }), []);
  });
}
for (const role of ["anon", "service_role"]) {
  test(`legacy JWT role ${role}: only anon is accepted`, () => {
    const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.fixture`;
    assert.equal(validateEnvironment({ ...env, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: token }).length === 0, role === "anon");
  });
}
test("rejects missing/private keys, other projects and test build override", () => {
  for (const patch of [
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ["sb", "secret", "guard", "fixture"].join("_") },
    { NEXT_PUBLIC_SUPABASE_URL: "https://another.supabase.co" },
    { FORCE_TEST_BUILD_DIR: ".next-audit11" },
  ]) assert.notDeepEqual(validateEnvironment({ ...env, ...patch }), []);
});

function withExport(callback) {
  const directory = mkdtempSync(join(tmpdir(), "force-export-guard-"));
  try {
    for (const file of ["index.html", "404.html", "catalogo/index.html", "cuenta/callback/index.html", "_headers"]) {
      mkdirSync(dirname(join(directory, file)), { recursive: true });
      writeFileSync(join(directory, file), file.endsWith("html") ? "<html></html>" : "/*\n X-Frame-Options: DENY");
    }
    writeFileSync(join(directory, "bundle.js"), JSON.stringify([env.NEXT_PUBLIC_FORCE_API_URL, env.NEXT_PUBLIC_SUPABASE_URL]));
    callback(directory);
  } finally { rmSync(directory, { recursive: true, force: true }); }
}

test("accepts a complete export with the expected API", () => withExport((directory) => {
  const result = validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL);
  assert.deepEqual(result.errors, []);
  assert.equal(result.htmlFiles, 4);
}));
test("rejects stale, incomplete exports", () => withExport((directory) => {
  rmSync(join(directory, "404.html"));
  assert.notDeepEqual(validateExport(directory, "https://other.force-fixture.dev/api/v1").errors, []);
}));
test("permits only the audited inert SDK defaults object", () => withExport((directory) => {
  writeFileSync(join(directory, "sdk.js"), 'const defaults={url:"http://localhost:9999",storageKey:"supabase.auth.token",autoRefreshToken:!0,persistSession:!0,detectSessionInUrl:!0,headers:{}};');
  const result = validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL);
  assert.deepEqual(result.errors, []);
  assert.equal(result.inertSdkDefaults, 1);
}));
test("still rejects localhost:9999 as an application URL", () => withExport((directory) => {
  writeFileSync(join(directory, "app.js"), 'fetch("http://localhost:9999");');
  assert.notDeepEqual(validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL).errors, []);
}));
test("rejects a privileged JWT embedded outside the configured key", () => withExport((directory) => {
  const token = ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url"), "fixture"].join(".");
  writeFileSync(join(directory, "leaked.js"), JSON.stringify(token));
  assert.ok(validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL).errors.includes("A privileged JWT was detected; contents suppressed."));
}));
for (const url of ["http://localhost:18080/api/v1", "http://127.0.0.1:18080/api/v1", "http:\\/\\/127.0.0.1:18080/api/v1", "http://[::1]:3000/"]) {
  test(`rejects an embedded loopback URL: ${url}`, () => withExport((directory) => {
    writeFileSync(join(directory, "stale.js"), url);
    assert.notDeepEqual(validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL).errors, []);
  }));
}
for (const file of [".env", "app.key", "db.crt", "bundle.js.map"]) {
  test(`rejects a private or unapproved export file: ${file}`, () => withExport((directory) => {
    writeFileSync(join(directory, file), "fixture");
    assert.notDeepEqual(validateExport(directory, env.NEXT_PUBLIC_FORCE_API_URL).errors, []);
  }));
}
