import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { TablighDatabase } from "../src/db/database.js";
import {
  clearAccessCertsCache,
  parseAccessConfigFromEnv,
  verifyCloudflareAccessJwt,
} from "../src/server/access.js";
import { createApp } from "../src/server/app.js";

function toBase64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function signRs256Jwt(
  payload: Record<string, unknown>,
  privateKey: crypto.KeyObject,
  kid: string,
): string {
  const headerSeg = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const payloadSeg = toBase64Url(JSON.stringify(payload));
  const signature = crypto.sign("RSA-SHA256", Buffer.from(`${headerSeg}.${payloadSeg}`), privateKey);
  return `${headerSeg}.${payloadSeg}.${toBase64Url(signature)}`;
}

describe("Cloudflare Access RS256 JWKS JWT verification & Hono middleware", () => {
  beforeEach(() => {
    clearAccessCertsCache();
  });

  it("parses CF_ACCESS_* env vars safely", () => {
    expect(parseAccessConfigFromEnv({})).toBeNull();
    expect(parseAccessConfigFromEnv({ CF_ACCESS_TEAM: "saif.cloudflareaccess.com" })).toBeNull();

    const parsed = parseAccessConfigFromEnv({
      CF_ACCESS_TEAM: "https://saif.cloudflareaccess.com/",
      CF_ACCESS_AUD: "aud-123",
      CF_ACCESS_ALLOWED_EMAILS: "Ridlo@Example.com, ops@example.com ",
    });
    expect(parsed).toEqual({
      team: "saif.cloudflareaccess.com",
      aud: "aud-123",
      allowedEmails: ["ridlo@example.com", "ops@example.com"],
    });
  });

  it("verifies valid RS256 JWTs, rejects invalid tokens, and refreshes rotated JWKS kids", async () => {
    const key1 = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const key2 = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk1 = { ...(key1.publicKey.export({ format: "jwk" }) as crypto.JsonWebKey), kid: "k1" };
    const jwk2 = { ...(key2.publicKey.export({ format: "jwk" }) as crypto.JsonWebKey), kid: "k2" };

    let certFetches = 0;
    let serveRotatedKey = false;
    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "https://team.cloudflareaccess.com/cdn-cgi/access/certs") {
        certFetches += 1;
        const keys = serveRotatedKey ? [jwk1, jwk2] : [jwk1];
        return new Response(JSON.stringify({ keys }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("Not found", { status: 404 });
    };

    const config = {
      team: "team.cloudflareaccess.com",
      aud: "aud-tag-xyz",
      allowedEmails: ["ridlo@example.com"],
    };
    const nowMs = 1_800_000_000_000;
    const expFuture = Math.floor(nowMs / 1000) + 600;
    const expPast = Math.floor(nowMs / 1000) - 60;

    // 1. Valid header JWT
    const validToken = signRs256Jwt(
      {
        aud: ["aud-tag-xyz"],
        iss: "https://team.cloudflareaccess.com",
        exp: expFuture,
        email: "Ridlo@Example.com",
      },
      key1.privateKey,
      "k1",
    );
    const resHeader = await verifyCloudflareAccessJwt(
      { "cf-access-jwt-assertion": validToken },
      config,
      { fetchFn: mockFetch, nowMs },
    );
    expect(resHeader.ok).toBe(true);
    expect(resHeader.email).toBe("Ridlo@Example.com");
    expect(certFetches).toBe(1);

    // 2. Valid CF_Authorization cookie reuses cached JWKS (no second fetch)
    const resCookie = await verifyCloudflareAccessJwt(
      { cookie: `foo=bar; CF_Authorization=${validToken}; baz=1` },
      config,
      { fetchFn: mockFetch, nowMs },
    );
    expect(resCookie.ok).toBe(true);
    expect(certFetches).toBe(1);

    // 3. Rejects missing, expired, wrong aud, wrong iss, tampered sig, disallowed email
    expect((await verifyCloudflareAccessJwt({}, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    const expiredToken = signRs256Jwt(
      { aud: "aud-tag-xyz", iss: "https://team.cloudflareaccess.com", exp: expPast, email: "ridlo@example.com" },
      key1.privateKey,
      "k1",
    );
    expect((await verifyCloudflareAccessJwt({ "cf-access-jwt-assertion": expiredToken }, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    const wrongAudToken = signRs256Jwt(
      { aud: "wrong-aud", iss: "https://team.cloudflareaccess.com", exp: expFuture, email: "ridlo@example.com" },
      key1.privateKey,
      "k1",
    );
    expect((await verifyCloudflareAccessJwt({ "cf-access-jwt-assertion": wrongAudToken }, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    const wrongIssToken = signRs256Jwt(
      { aud: "aud-tag-xyz", iss: "https://other.cloudflareaccess.com", exp: expFuture, email: "ridlo@example.com" },
      key1.privateKey,
      "k1",
    );
    expect((await verifyCloudflareAccessJwt({ "cf-access-jwt-assertion": wrongIssToken }, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    const tampered = `${validToken.slice(0, -4)}AAAA`;
    expect((await verifyCloudflareAccessJwt({ "cf-access-jwt-assertion": tampered }, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    const disallowedEmailToken = signRs256Jwt(
      { aud: "aud-tag-xyz", iss: "https://team.cloudflareaccess.com", exp: expFuture, email: "stranger@example.com" },
      key1.privateKey,
      "k1",
    );
    expect((await verifyCloudflareAccessJwt({ "cf-access-jwt-assertion": disallowedEmailToken }, config, { fetchFn: mockFetch, nowMs })).ok).toBe(false);

    // 4. Key rotation: unknown kid triggers one JWKS refresh and succeeds
    serveRotatedKey = true;
    const rotatedToken = signRs256Jwt(
      { aud: "aud-tag-xyz", iss: "https://team.cloudflareaccess.com", exp: expFuture, email: "ridlo@example.com" },
      key2.privateKey,
      "k2",
    );
    const resRotated = await verifyCloudflareAccessJwt(
      { "cf-access-jwt-assertion": rotatedToken },
      config,
      { fetchFn: mockFetch, nowMs },
    );
    expect(resRotated.ok).toBe(true);
    expect(certFetches).toBe(2);
  });

  it("protects Hono routes fail-closed when configured and keeps /api/health open", async () => {
    const key = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk = { ...(key.publicKey.export({ format: "jwk" }) as crypto.JsonWebKey), kid: "k-app" };
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });

    const db = new TablighDatabase(":memory:");
    const protectedApp = createApp({
      db,
      demoMode: false,
      port: 8791,
      fetchFn: mockFetch,
      accessConfig: {
        team: "saif.cloudflareaccess.com",
        aud: "aud-app",
        allowedEmails: ["ridlo@example.com"],
      },
    });

    const openApp = createApp({ db, demoMode: false, port: 8791 });

    try {
      // Unconfigured app passes through openly
      expect((await openApp.request("/api/overview")).status).toBe(200);
      const openHealth = (await (await openApp.request("/api/health")).json()) as { authMode: string };
      expect(openHealth.authMode).toBe("open-local");

      // Protected app leaves /api/health public while rejecting unauthenticated routes
      const healthRes = await protectedApp.request("/api/health");
      expect(healthRes.status).toBe(200);
      expect(((await healthRes.json()) as { authMode: string }).authMode).toBe("cloudflare-access");

      expect((await protectedApp.request("/")).status).toBe(401);
      expect((await protectedApp.request("/api/overview")).status).toBe(401);

      // Malformed null JSON segments (`{"alg":...}` missing -> `null`) must fail closed with 401, never 500
      const nullJsonJwtRes = await protectedApp.request("/api/overview", {
        headers: { "cf-access-jwt-assertion": "bnVsbA.bnVsbA.AAAA" },
      });
      expect(nullJsonJwtRes.status).toBe(401);

      // Non-RSA JWK in JWKS endpoint must be ignored safely without throwing 500
      const ecOnlyFetch: typeof fetch = async () =>
        new Response(JSON.stringify({ keys: [{ kty: "EC", kid: "ec-1", crv: "P-256", x: "a", y: "b" }] }), {
          status: 200,
        });
      clearAccessCertsCache();
      const ecRes = await verifyCloudflareAccessJwt(
        { "cf-access-jwt-assertion": `${toBase64Url(JSON.stringify({ alg: "RS256", kid: "ec-1" }))}.${toBase64Url(JSON.stringify({ aud: "aud-app", iss: "https://saif.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }))}.AAAA` },
        { team: "saif.cloudflareaccess.com", aud: "aud-app" },
        { fetchFn: ecOnlyFetch },
      );
      expect(ecRes.ok).toBe(false);

      const jwt = signRs256Jwt(
        {
          aud: "aud-app",
          iss: "https://saif.cloudflareaccess.com",
          exp: Math.floor(Date.now() / 1000) + 600,
          email: "ridlo@example.com",
        },
        key.privateKey,
        "k-app",
      );

      const okHtml = await protectedApp.request("/", {
        headers: { "cf-access-jwt-assertion": jwt },
      });
      expect(okHtml.status).toBe(200);
      expect(okHtml.headers.get("x-tabligh-auth")).toBe("cloudflare-access");

      const okApi = await protectedApp.request("/api/overview", {
        headers: { cookie: `CF_Authorization=${jwt}` },
      });
      expect(okApi.status).toBe(200);
    } finally {
      db.close();
    }
  });
});
