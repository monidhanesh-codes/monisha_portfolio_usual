import { NextResponse } from "next/server";
import {
  NO_STORE_HEADERS,
  checkSameOrigin,
  revokeRequestToken,
} from "@/lib/case-study-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!checkSameOrigin(request)) {
    return NextResponse.json(
      { error: "Forbidden request." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  revokeRequestToken(request);

  return NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
