import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/server/authStore";

const SESSION_COOKIE = "did_session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      identifier: session.identifier,
      method: session.method,
      authenticatedAt: session.authenticatedAt,
    },
  });
}
