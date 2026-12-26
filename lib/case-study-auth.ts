import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes max temporary access
const IP_WINDOW_MS = 15 * 60 * 1000; // 15-minute sliding window
const IP_MAX_FAILURES = 5; // 5 failed attempts before cooldown
const IP_COOLDOWN_MS = 15 * 60 * 1000; // 15-minute cooldown after repeated failures
const GLOBAL_WINDOW_MS = 15 * 60 * 1000;
const GLOBAL_MAX_FAILURES = 30;
const GLOBAL_COOLDOWN_MS = 5 * 60 * 1000;

interface RateLimitBucket {
  failures: number[];
  cooldownUntil: number;
}

interface AuthStore {
  ipBuckets: Map<string, RateLimitBucket>;
  globalBucket: RateLimitBucket;
  revokedJtis: Map<string, number>;
  ephemeralSecret: string;
}

const globalForAuth = globalThis as typeof globalThis & {
  __caseStudyAuthStore?: AuthStore;
};

function getStore(): AuthStore {
  if (!globalForAuth.__caseStudyAuthStore) {
    globalForAuth.__caseStudyAuthStore = {
      ipBuckets: new Map(),
      globalBucket: { failures: [], cooldownUntil: 0 },
      revokedJtis: new Map(),
      ephemeralSecret: crypto.randomBytes(32).toString("hex"),
    };
  }
  return globalForAuth.__caseStudyAuthStore;
}

function getSigningSecret(): string {
  const configured = process.env.CASE_STUDY_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  // Ephemeral CSPRNG secret per server process if env var is omitted
  return getStore().ephemeralSecret;
}

function pruneRevoked(now: number) {
  const { revokedJtis } = getStore();
  for (const [jti, exp] of revokedJtis.entries()) {
    if (exp <= now) revokedJtis.delete(jti);
  }
}

function pruneBucket(bucket: RateLimitBucket, windowMs: number, now: number) {
  const cutoff = now - windowMs;
  bucket.failures = bucket.failures.filter((ts) => ts > cutoff);
}

function pruneIpBuckets(now: number) {
  const { ipBuckets } = getStore();
  if (ipBuckets.size < 250) return;
  for (const [ip, bucket] of ipBuckets.entries()) {
    pruneBucket(bucket, IP_WINDOW_MS, now);
    if (bucket.failures.length === 0 && bucket.cooldownUntil <= now) {
      ipBuckets.delete(ip);
    }
  }
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  return "local";
}

export function checkSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser / same-origin clients may omit Origin

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function checkRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const store = getStore();
  pruneIpBuckets(now);

  // Check global cooldown safeguard
  if (store.globalBucket.cooldownUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((store.globalBucket.cooldownUntil - now) / 1000)
      ),
    };
  }

  const bucket = store.ipBuckets.get(clientKey);
  if (bucket && bucket.cooldownUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.cooldownUntil - now) / 1000)
      ),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(clientKey: string): {
  coolingDown: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const store = getStore();

  let ipBucket = store.ipBuckets.get(clientKey);
  if (!ipBucket) {
    ipBucket = { failures: [], cooldownUntil: 0 };
    store.ipBuckets.set(clientKey, ipBucket);
  }

  pruneBucket(ipBucket, IP_WINDOW_MS, now);
  ipBucket.failures.push(now);

  pruneBucket(store.globalBucket, GLOBAL_WINDOW_MS, now);
  store.globalBucket.failures.push(now);

  let coolingDown = false;
  let retryAfterSeconds = 0;

  if (ipBucket.failures.length >= IP_MAX_FAILURES) {
    ipBucket.cooldownUntil = now + IP_COOLDOWN_MS;
    ipBucket.failures = [];
    coolingDown = true;
    retryAfterSeconds = Math.ceil(IP_COOLDOWN_MS / 1000);
  }

  if (store.globalBucket.failures.length >= GLOBAL_MAX_FAILURES) {
    store.globalBucket.cooldownUntil = now + GLOBAL_COOLDOWN_MS;
    store.globalBucket.failures = [];
    coolingDown = true;
    retryAfterSeconds = Math.max(
      retryAfterSeconds,
      Math.ceil(GLOBAL_COOLDOWN_MS / 1000)
    );
  }

  return { coolingDown, retryAfterSeconds };
}

export function clearFailedAttempts(clientKey: string): void {
  getStore().ipBuckets.delete(clientKey);
}

export function isPasswordHashConfigured(): boolean {
  const hash = process.env.CASE_STUDY_PASSWORD_HASH?.trim() ?? "";
  // Valid bcrypt hash format ($2a$, $2b$, $2y$, 60 chars)
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash);
}

export async function verifyCaseStudyPassword(
  submitted: string
): Promise<boolean> {
  const hash = process.env.CASE_STUDY_PASSWORD_HASH?.trim() ?? "";
  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash)) {
    return false;
  }
  return bcrypt.compare(submitted, hash);
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
}

export function issueTemporaryToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + TOKEN_TTL_MS;
  const jti = crypto.randomBytes(18).toString("base64url");
  const payload = `${jti}.${expiresAt}`;
  const signature = signPayload(payload);
  return { token: `${payload}.${signature}`, expiresAt };
}

function parseAndVerifyToken(
  token: string
): { jti: string; expiresAt: number } | null {
  if (!token || token.length > 256) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [jti, expStr, providedSig] = parts;
  if (!jti || !/^\d+$/.test(expStr) || !providedSig) return null;

  const payload = `${jti}.${expStr}`;
  const expectedSig = signPayload(payload);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  const expiresAt = Number(expStr);
  const now = Date.now();
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;

  pruneRevoked(now);
  if (getStore().revokedJtis.has(jti)) return null;

  return { jti, expiresAt };
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}

export function verifyRequestToken(
  request: Request
): { jti: string; expiresAt: number } | null {
  const token = extractBearerToken(request);
  if (!token) return null;
  return parseAndVerifyToken(token);
}

export function revokeRequestToken(request: Request): boolean {
  const verified = verifyRequestToken(request);
  if (!verified) return false;
  getStore().revokedJtis.set(verified.jti, verified.expiresAt);
  return true;
}

export function getProtectedCaseStudyUrl(): string | null {
  const raw = process.env.HRB_CASE_STUDY_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  Expires: "0",
} as const;
