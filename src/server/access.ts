import crypto from "node:crypto";
import type { MiddlewareHandler } from "hono";

export interface CloudflareAccessConfig {
  team: string;
  aud: string;
  allowedEmails?: string[];
}

export interface AccessVerifyResult {
  ok: boolean;
  email?: string;
  reason?: string;
}

interface CertCacheEntry {
  fetchedAtMs: number;
  keysByKid: Map<string, crypto.KeyObject>;
}

const CERT_CACHE_TTL_MS = 3_600_000;
const certCache = new Map<string, CertCacheEntry>();

function normalizeTeamDomain(rawTeam: string): string {
  return rawTeam
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

/**
 * Parses Cloudflare Access verification settings from environment variables.
 * Returns `null` unless both `CF_ACCESS_TEAM` and `CF_ACCESS_AUD` are set.
 */
export function parseAccessConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): CloudflareAccessConfig | null {
  const teamRaw = env.CF_ACCESS_TEAM?.trim();
  const aud = env.CF_ACCESS_AUD?.trim();
  if (!teamRaw || !aud) {
    return null;
  }

  const team = normalizeTeamDomain(teamRaw);
  if (!team) {
    return null;
  }

  const allowedEmailsRaw = env.CF_ACCESS_ALLOWED_EMAILS?.trim();
  const allowedEmails = allowedEmailsRaw
    ? allowedEmailsRaw
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    : undefined;

  return {
    team,
    aud,
    ...(allowedEmails && allowedEmails.length > 0 ? { allowedEmails } : {}),
  };
}

/** Clears the cached Cloudflare Access JWKS public keys (primarily for tests). */
export function clearAccessCertsCache(): void {
  certCache.clear();
}

function getHeaderCaseInsensitive(
  headers: Headers | Record<string, string | undefined>,
  name: string,
): string | undefined {
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    return headers.get(name) ?? undefined;
  }
  const lowerTarget = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lowerTarget) {
      return v;
    }
  }
  return undefined;
}

function extractAccessToken(
  headers: Headers | Record<string, string | undefined>,
): string | null {
  const assertion = getHeaderCaseInsensitive(headers, "cf-access-jwt-assertion")?.trim();
  if (assertion) {
    return assertion;
  }

  const cookieHeader = getHeaderCaseInsensitive(headers, "cookie");
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith("CF_Authorization=")) {
      const val = trimmed.slice("CF_Authorization=".length).trim();
      if (val) {
        return val;
      }
    }
  }
  return null;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${padding}`, "base64");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchAccessCerts(
  team: string,
  fetchFn: typeof fetch,
  nowMs: number,
  forceRefresh: boolean,
): Promise<Map<string, crypto.KeyObject>> {
  const cached = certCache.get(team);
  if (cached && !forceRefresh && nowMs - cached.fetchedAtMs < CERT_CACHE_TTL_MS) {
    return cached.keysByKid;
  }

  const response = await fetchFn(`https://${team}/cdn-cgi/access/certs`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`JWKS fetch failed with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    keys?: Array<crypto.JsonWebKey & { kid?: string; kty?: string }>;
  };
  const keysByKid = new Map<string, crypto.KeyObject>();
  for (const jwk of payload.keys ?? []) {
    if (!jwk || jwk.kty !== "RSA" || typeof jwk.kid !== "string" || !jwk.kid) {
      continue;
    }
    try {
      const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
      keysByKid.set(jwk.kid, publicKey);
    } catch {
      // Skip malformed JWK entries rather than failing valid keys
    }
  }

  certCache.set(team, { fetchedAtMs: nowMs, keysByKid });
  return keysByKid;
}

/**
 * Verifies a Cloudflare Access RS256 JWT (`cf-access-jwt-assertion` header or
 * `CF_Authorization` cookie) against the team's JWKS endpoint using zero external dependencies.
 */
export async function verifyCloudflareAccessJwt(
  headers: Headers | Record<string, string | undefined>,
  rawConfig: CloudflareAccessConfig,
  options: { fetchFn?: typeof fetch; nowMs?: number } = {},
): Promise<AccessVerifyResult> {
  const team = normalizeTeamDomain(rawConfig.team);
  const fetchFn = options.fetchFn ?? fetch;
  const nowMs = options.nowMs ?? Date.now();

  const token = extractAccessToken(headers);
  if (!token) {
    return { ok: false, reason: "Missing Cloudflare Access JWT token." };
  }

  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { ok: false, reason: "Malformed JWT structure." };
  }

  const [headerSeg, payloadSeg, sigSeg] = parts;
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;

  try {
    const parsedHeader: unknown = JSON.parse(base64UrlDecode(headerSeg).toString("utf8"));
    const parsedPayload: unknown = JSON.parse(base64UrlDecode(payloadSeg).toString("utf8"));
    if (!isPlainObject(parsedHeader) || !isPlainObject(parsedPayload)) {
      return { ok: false, reason: "JWT header and payload must be JSON objects." };
    }
    header = parsedHeader;
    payload = parsedPayload;
  } catch {
    return { ok: false, reason: "Invalid JWT JSON encoding." };
  }

  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    return { ok: false, reason: "Unsupported JWT algorithm or missing kid." };
  }

  let keysByKid: Map<string, crypto.KeyObject>;
  try {
    keysByKid = await fetchAccessCerts(team, fetchFn, nowMs, false);
    if (!keysByKid.has(header.kid)) {
      keysByKid = await fetchAccessCerts(team, fetchFn, nowMs, true);
    }
  } catch (err) {
    return {
      ok: false,
      reason: `Failed to fetch Cloudflare Access certs: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const publicKey = keysByKid.get(header.kid);
  if (!publicKey) {
    return { ok: false, reason: `Unknown signing key id '${header.kid}'.` };
  }

  let signatureValid = false;
  try {
    signatureValid = crypto.verify(
      "RSA-SHA256",
      Buffer.from(`${headerSeg}.${payloadSeg}`),
      publicKey,
      base64UrlDecode(sigSeg),
    );
  } catch {
    signatureValid = false;
  }
  if (!signatureValid) {
    return { ok: false, reason: "Invalid JWT signature." };
  }

  const audMatches =
    typeof payload.aud === "string"
      ? payload.aud === rawConfig.aud
      : Array.isArray(payload.aud) && payload.aud.includes(rawConfig.aud);
  if (!audMatches) {
    return { ok: false, reason: "JWT audience mismatch." };
  }

  if (payload.iss !== `https://${team}`) {
    return { ok: false, reason: "JWT issuer mismatch." };
  }

  if (typeof payload.exp !== "number" || payload.exp * 1000 <= nowMs) {
    return { ok: false, reason: "JWT token expired." };
  }

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (rawConfig.allowedEmails && rawConfig.allowedEmails.length > 0) {
    const allowedSet = new Set(rawConfig.allowedEmails.map((e) => e.toLowerCase()));
    if (!email || !allowedSet.has(email.toLowerCase())) {
      return { ok: false, reason: "Authenticated email is not in allowedEmails." };
    }
  }

  return {
    ok: true,
    email: email || "access",
  };
}

/**
 * Hono middleware enforcing fail-closed Cloudflare Access JWT verification
 * across all routes except `publicPaths` (defaults to `["/api/health"]`).
 */
export function cloudflareAccessMiddleware(options: {
  config: CloudflareAccessConfig;
  fetchFn?: typeof fetch;
  publicPaths?: string[];
}): MiddlewareHandler {
  const publicPaths = new Set(options.publicPaths ?? ["/api/health"]);

  return async (c, next) => {
    if (publicPaths.has(c.req.path)) {
      await next();
      return;
    }

    let result: AccessVerifyResult;
    try {
      result = await verifyCloudflareAccessJwt(c.req.raw.headers, options.config, {
        fetchFn: options.fetchFn,
      });
    } catch (err) {
      result = {
        ok: false,
        reason: err instanceof Error ? err.message : "Cloudflare Access JWT verification failed.",
      };
    }

    if (!result.ok) {
      if (c.req.path.startsWith("/api/")) {
        return c.json(
          {
            error: "Unauthorized",
            reason: result.reason ?? "Cloudflare Access JWT verification failed.",
          },
          401,
        );
      }
      return c.text(`Unauthorized: ${result.reason ?? "Cloudflare Access JWT required."}`, 401);
    }

    c.header("x-tabligh-auth", "cloudflare-access");
    await next();
  };
}
