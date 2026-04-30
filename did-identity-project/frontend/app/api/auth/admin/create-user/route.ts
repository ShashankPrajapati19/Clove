import { NextRequest, NextResponse } from "next/server";
import { createUser } from "@/lib/server/userDb";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+91[6-9]\d{9}$/;

export async function POST(req: NextRequest) {
  try {
    const adminKey = req.headers.get("x-admin-key") ?? "";
    const expectedAdminKey = process.env.ADMIN_SETUP_KEY ?? "";
    if (!expectedAdminKey || adminKey !== expectedAdminKey) {
      return NextResponse.json({ error: "Unauthorized admin request." }, { status: 401 });
    }

    const body = (await req.json()) as {
      method?: "email" | "phone" | "google";
      email?: string;
      phone?: string;
      password?: string;
    };

    const method = body.method;
    const password = body.password?.trim() ?? "";
    if (!method || !["email", "phone", "google"].includes(method)) {
      return NextResponse.json({ error: "Invalid method." }, { status: 400 });
    }
    if (method !== "google" && password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const email = body.email?.trim().toLowerCase() ?? "";
    const phone = body.phone?.trim() ?? "";
    if ((method === "email" || method === "google") && !EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (method === "google" && !email.endsWith("@gmail.com")) {
      return NextResponse.json({ error: "Google accounts must use Gmail." }, { status: 400 });
    }
    if (method === "phone" && !MOBILE_REGEX.test(phone)) {
      return NextResponse.json({ error: "Phone must be +91 followed by 10 digits." }, { status: 400 });
    }

    const created = await createUser({
      provider: method,
      email: method === "phone" ? undefined : email,
      phone: method === "phone" ? phone : undefined,
      password: method === "google" ? undefined : password,
    });

    return NextResponse.json({
      success: true,
      user: { id: created._id, email: created.email, phone: created.phone, provider: created.provider },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create user.";
    if (message.includes("unique")) {
      return NextResponse.json({ error: "User already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to create user." }, { status: 500 });
  }
}
