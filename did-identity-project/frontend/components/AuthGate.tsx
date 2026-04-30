"use client";

import { FormEvent, useMemo, useState } from "react";

type AuthGateProps = {
  onAuthenticated: (user: { identifier: string; method: "email" | "phone" }) => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [status, setStatus] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"default" | "success" | "error">("default");
  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    if (password.trim().length < 8) return false;
    if (method === "phone") return phone.trim().length >= 10;
    if (mode === "signup" && confirmPassword.trim() !== password.trim()) return false;
    return email.trim().length > 5;
  }, [mode, method, email, phone, password, confirmPassword]);

  async function submitAuth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setStatusType("default");
    setStatus(mode === "signin" ? "Signing in..." : "Creating account...");
    try {
      const endpoint = mode === "signin" ? "/api/auth/basic-login" : "/api/auth/register";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          email,
          phone,
          password,
        }),
      });
      const data = (await response.json()) as {
        authenticated?: boolean;
        user?: { identifier?: string; method?: "email" | "phone" };
        error?: string;
      };
      if (!response.ok || !data.authenticated || !data.user?.identifier || !data.user.method) {
        throw new Error(data.error ?? "Login failed.");
      }
      setStatusType("success");
      setStatus(mode === "signin" ? "Login successful. Redirecting..." : "Account created. Redirecting...");
      onAuthenticated({ identifier: data.user.identifier, method: data.user.method });
    } catch (error) {
      setStatusType("error");
      if (mode === "signin") {
        setStatus(
          error instanceof Error
            ? `${error.message} New user? Switch to Create Account.`
            : "Unable to login. New user? Switch to Create Account.",
        );
      } else {
        setStatus(error instanceof Error ? error.message : "Unable to create account.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card card animate-rise">
      <div className="auth-header">
        <p className="eyebrow">Secure access required</p>
        <h2 className="section-title">{mode === "signin" ? "Sign in to continue" : "Create your account"}</h2>
        <p className="muted">Use registered credentials only. Unknown users are blocked by database verification.</p>
      </div>

      <div className="btn-row auth-tabs">
        <button
          className={`btn ${mode === "signin" ? "btn-primary" : "btn-ghost"} auth-tab`}
          onClick={() => {
            setMode("signin");
            setStatus(null);
          }}
          type="button"
        >
          Sign In
        </button>
        <button
          className={`btn ${mode === "signup" ? "btn-primary" : "btn-ghost"} auth-tab`}
          onClick={() => {
            setMode("signup");
            setStatus(null);
          }}
          type="button"
        >
          Create Account
        </button>
      </div>

      <div className="btn-row auth-tabs">
        <button
          className={`btn ${method === "email" ? "btn-primary" : "btn-ghost"} auth-tab`}
          onClick={() => setMethod("email")}
          type="button"
        >
          Email
        </button>
        <button
          className={`btn ${method === "phone" ? "btn-primary" : "btn-ghost"} auth-tab`}
          onClick={() => setMethod("phone")}
          type="button"
        >
          Phone
        </button>
      </div>

      <form className="auth-form auth-divider" onSubmit={submitAuth}>
        {method === "email" && (
          <input
            className="input"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        )}
        {method === "phone" && (
          <input
            className="input"
            type="tel"
            placeholder="+919876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        )}
        <input
          className="input"
          type="password"
          minLength={8}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {mode === "signup" && (
          <input
            className="input"
            type="password"
            minLength={8}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        )}
        <button className="btn btn-primary" disabled={loading || !canSubmit} type="submit">
          {loading ? (mode === "signin" ? "Signing in..." : "Creating...") : mode === "signin" ? "Login" : "Create Account"}
        </button>
      </form>

      {status && <p className={`status ${statusType !== "default" ? statusType : ""}`}>{status}</p>}
    </section>
  );
}
