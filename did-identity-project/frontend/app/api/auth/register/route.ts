import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/server/authStore";
import { createUser } from "@/lib/server/userDb";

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
      return NextResponse.json({ error: "Invalid registration method." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    let identifier = "";
    if (method === "email") {
      const email = body.email?.trim().toLowerCase() ?? "";
      if (!EMAIL_REGEX.test(email)) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }
      identifier = email;
      await createUser({ provider: "email", email, password });
    } else {
      const rawPhone = body.phone?.trim() ?? "";
      const digits = rawPhone.replace(/\D/g, "");
      const normalized = /^\d{10}$/.test(digits) ? `+91${digits}` : rawPhone;
      if (!MOBILE_REGEX.test(normalized)) {
        return NextResponse.json({ error: "Enter valid Indian phone format: +91 followed by 10 digits." }, { status: 400 });
      }
      identifier = normalized;
      await createUser({ provider: "phone", phone: normalized, password });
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create account.";
    if (message.includes("unique")) {
      return NextResponse.json({ error: "User already exists. Please sign in instead." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to create account." }, { status: 500 });
  }
}
