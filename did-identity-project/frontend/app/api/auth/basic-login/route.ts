import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/server/authStore";
import { findUserByIdentifier, verifyUserPassword } from "@/lib/server/userDb";

const SESSION_COOKIE = "did_session";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+91[6-9]\d{9}$/;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      method?: "email" | "phone";
      email?: string;
      phone?: string;
      password?: string;
    };
    const method = body.method;
    const password = body.password?.trim() ?? "";

    if (!method || !["email", "phone"].includes(method)) {
      return NextResponse.json({ error: "Invalid login method." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password is required (min 8 characters)." }, { status: 400 });
    }

    let identifier = "";
    if (method === "email") {
      identifier = body.email?.trim().toLowerCase() ?? "";
      if (!EMAIL_REGEX.test(identifier)) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }
    } else {
      const rawPhone = body.phone?.trim() ?? "";
      const digits = rawPhone.replace(/\D/g, "");
      const normalized = /^\d{10}$/.test(digits) ? `+91${digits}` : rawPhone;
      if (!MOBILE_REGEX.test(normalized)) {
        return NextResponse.json(
          { error: "Enter valid Indian phone format: +91 followed by 10 digits." },
          { status: 400 },
        );
      }
      identifier = normalized;
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return NextResponse.json({ error: "User not found or not authorized." }, { status: 401 });
    }
    if (method !== user.provider) {
      return NextResponse.json({ error: "Use the correct login method for this account." }, { status: 401 });
    }

    const validPassword = await verifyUserPassword(user, password);
    if (!validPassword) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = createSession(identifier, method);
    const response = NextResponse.json({
      authenticated: true,
      user: { identifier, method },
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
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
