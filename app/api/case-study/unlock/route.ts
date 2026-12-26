import { NextResponse } from "next/server";
import {
  NO_STORE_HEADERS,
  checkRateLimit,
  checkSameOrigin,
  clearFailedAttempts,
  getClientKey,
  isPasswordHashConfigured,
  issueTemporaryToken,
  recordFailedAttempt,
  verifyCaseStudyPassword,
} from "@/lib/case-study-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256;

export async function POST(request: Request) {
  if (!checkSameOrigin(request)) {
    return NextResponse.json(
      { error: "Forbidden request." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Invalid request format." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!isPasswordHashConfigured()) {
    return NextResponse.json(
      { error: "Authentication is temporarily unavailable." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const clientKey = getClientKey(request);
  const rateLimit = checkRateLimit(clientKey);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "Too many failed attempts. Please wait before trying again.",
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const password =
    body && typeof body === "object" && "password" in body
      ? (body as { password: unknown }).password
      : undefined;

  if (typeof password !== "string" || !/^\d{4}$/.test(password)) {
    return NextResponse.json(
      { error: "Please enter all 4 digits." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const isValid = await verifyCaseStudyPassword(password);

  if (!isValid) {
    const status = recordFailedAttempt(clientKey);
    if (status.coolingDown) {
      return NextResponse.json(
        {
          error: "Too many failed attempts. Please wait before trying again.",
          retryAfterSeconds: status.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(status.retryAfterSeconds),
          },
        }
      );
    }

    return NextResponse.json(
      { error: "Incorrect password. Please try again." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  clearFailedAttempts(clientKey);
  const { token, expiresAt } = issueTemporaryToken();

  return NextResponse.json(
    { ok: true, token, expiresAt },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
