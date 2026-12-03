import assert from "node:assert";
import {
  buildAuthorizedRequestHeaders,
  extractFormsAndEndpoints,
  runAuthorizedDastAssessment,
  validateDastTargetUrl,
} from "../lib/authorized-dast-engine";

async function main() {
  // 1. SSRF and scope validation checks
  assert.strictEqual(validateDastTargetUrl("http://127.0.0.1:8080").ok, false);
  assert.strictEqual(validateDastTargetUrl("http://169.254.169.254/latest").ok, false);
  assert.strictEqual(validateDastTargetUrl("https://evil.example.com", ["app.example.com"]).ok, false);
  assert.strictEqual(validateDastTargetUrl("https://app.example.com/login", ["app.example.com"]).ok, true);

  // 2. Credential stripping off-origin
  const sameOriginHeaders = buildAuthorizedRequestHeaders(
    "https://app.example.com",
    "https://app.example.com/profile",
    { cookie: "sid=secret", bearerToken: "tok_123", headers: { "X-Tenant": "acme" } }
  );
  assert.strictEqual(sameOriginHeaders.Cookie, "sid=secret");
  assert.strictEqual(sameOriginHeaders.Authorization, "Bearer tok_123");
  assert.strictEqual(sameOriginHeaders["X-Tenant"], "acme");

  const crossOriginHeaders = buildAuthorizedRequestHeaders(
    "https://app.example.com",
    "https://other.example.com/collect",
    { cookie: "sid=secret", bearerToken: "tok_123", headers: { "X-Tenant": "acme" } }
  );
  assert.strictEqual(crossOriginHeaders.Cookie, undefined);
  assert.strictEqual(crossOriginHeaders.Authorization, undefined);
  assert.strictEqual(crossOriginHeaders["X-Tenant"], undefined);

  // 3. Form + API route extraction
  const parsed = extractFormsAndEndpoints(
    `<html><body>
      <a href="/search?q=test">Search</a>
      <a href="/auth?next=/home">Login</a>
      <form method="get" action="/lookup"><input name="term" /><select name="mode"></select></form>
      <script>fetch("/api/v1/users")</script>
    </body></html>`,
    "https://app.example.com/",
    "https://app.example.com"
  );
  assert.strictEqual(parsed.forms.length, 1);
  assert.strictEqual(parsed.forms[0].method, "GET");
  assert.deepStrictEqual(parsed.forms[0].inputNames, ["term", "mode"]);
  assert(parsed.apiRoutes.includes("/api/v1/users"));

  // 4. Fail-closed unauthorized gate
  const unauth = await runAuthorizedDastAssessment({
    targetUrl: "https://app.example.com",
    dastAuthorized: false,
  });
  assert.strictEqual(unauth.status, "NOT_AUTHORIZED");
  assert.strictEqual(unauth.httpRequestsExecuted, 0);

  // 5. Mocked active probe tests (Authenticated headers + XSS reflection + Open Redirect + TRACE + CSP/XFO)
  const origFetch = globalThis.fetch;
  let sawAuthCookieOnApp = false;
  try {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method || "GET").toUpperCase();
      const hdrs = new Headers(init?.headers || {});
      if (url.startsWith("https://app.example.com") && hdrs.get("cookie") === "sid=secret") {
        sawAuthCookieOnApp = true;
      }

      if (method === "TRACE") {
        const canary = hdrs.get("x-xtrike-trace-canary") || "";
        return new Response(`TRACE / HTTP/1.1\r\nX-Xtrike-Trace-Canary: ${canary}`, {
          status: 200,
          headers: { "content-type": "message/http" },
        });
      }
      if (url.endsWith("/robots.txt") || url.endsWith("/.env") || url.endsWith("/.git/HEAD") || url.endsWith("/.git/config") || url.endsWith("/openapi.json") || url.endsWith("/swagger.json")) {
        return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain" } });
      }
      const u = new URL(url);
      if (u.pathname === "/auth" && u.searchParams.get("next")?.includes("xtrike-redirect-check.invalid")) {
        return new Response("", {
          status: 302,
          headers: { location: u.searchParams.get("next")! },
        });
      }
      if (u.pathname === "/search" && u.searchParams.get("q")) {
        return new Response(`<html><body>Results for ${u.searchParams.get("q")}</body></html>`, {
          status: 200,
          headers: {
            "content-type": "text/html",
            "strict-transport-security": "max-age=31536000",
            "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
            "x-frame-options": "DENY",
            "x-content-type-options": "nosniff",
          },
        });
      }
      return new Response(
        `<html><body>
          <a href="/search?q=hello">Search</a>
          <a href="/auth?next=/dash">Auth</a>
        </body></html>`,
        {
          status: 200,
          headers: {
            "content-type": "text/html",
            "strict-transport-security": "max-age=31536000",
            "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
            "x-frame-options": "DENY",
            "x-content-type-options": "nosniff",
          },
        }
      );
    }) as typeof fetch;

    const dastRes = await runAuthorizedDastAssessment({
      targetUrl: "https://app.example.com/",
      dastAuthorized: true,
      maxPages: 5,
      activeProbing: true,
      authContext: { cookie: "sid=secret" },
    });

    assert.strictEqual(dastRes.status, "EXECUTED");
    assert.strictEqual(dastRes.authenticatedMode, true);
    assert.strictEqual(sawAuthCookieOnApp, true);
    assert(dastRes.activeProbesExecuted >= 3, `Expected >=3 active probes, ran ${dastRes.activeProbesExecuted}`);
    const cwes = new Set(dastRes.findings.map((f) => f.cwe));
    assert(cwes.has("CWE-79"), `Missing reflected XSS CWE-79 in ${Array.from(cwes)}`);
    assert(cwes.has("CWE-601"), `Missing Open Redirect CWE-601 in ${Array.from(cwes)}`);
    assert(cwes.has("CWE-693"), `Missing TRACE XST CWE-693 in ${Array.from(cwes)}`);
    // Ensure redacted logs never leak raw cookie
    assert.strictEqual(dastRes.logs.some((l) => l.includes("sid=secret")), false);
  } finally {
    globalThis.fetch = origFetch;
  }

  console.log("ALL AUTHORIZED DAST AUTH + ACTIVE PROBE TESTS PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
