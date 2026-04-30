import { NextRequest, NextResponse } from "next/server";
import { jwtVerify, createRemoteJWKSet } from "jose";
import { createSession } from "@/lib/server/authStore";
import { findGoogleUserByEmail } from "@/lib/server/userDb";

const SESSION_COOKIE = "did_session";
const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

type GoogleJwtPayload = {
  email?: string;
  email_verified?: boolean;
  iss?: string;
  aud?: string;
};

export async function POST(req: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return NextResponse.json({ error: "Google OAuth not configured on server." }, { status: 500 });
    }

    const body = (await req.json()) as { credential?: string };
    const credential = body.credential?.trim();
    if (!credential) {
      return NextResponse.json({ error: "Missing Google credential token." }, { status: 400 });
    }

    const { payload } = await jwtVerify(credential, JWKS, {
      issuer: [...GOOGLE_ISSUERS],
      audience: clientId,
    });
    const googlePayload = payload as GoogleJwtPayload;
    const email = googlePayload.email?.toLowerCase();

    if (!email || !googlePayload.email_verified) {
      return NextResponse.json({ error: "Google account email is not verified." }, { status: 401 });
    }

    const user = await findGoogleUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "Google user is not registered in this system." }, { status: 401 });
    }

    const token = createSession(email, "google");
    const response = NextResponse.json({
      authenticated: true,
      user: { identifier: email, method: "google" as const },
    });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Google authentication failed." }, { status: 401 });
  }
}
