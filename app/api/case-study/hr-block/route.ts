import { NextResponse } from "next/server";
import {
  NO_STORE_HEADERS,
  getProtectedCaseStudyUrl,
  verifyRequestToken,
} from "@/lib/case-study-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const verified = verifyRequestToken(request);
  if (!verified) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const caseStudyUrl = getProtectedCaseStudyUrl();
  if (!caseStudyUrl) {
    return NextResponse.json(
      { error: "Case study is temporarily unavailable." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      title: "H&R Block — Unified Small Business Tax Filing Experience",
      summary:
        "A unified small business tax filing experience connecting Wave accounting with H&R Block to streamline data sync and filing into one seamless workflow.",
      caseStudyUrl,
      expiresAt: verified.expiresAt,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
