import crypto from "node:crypto";

type SessionRecord = {
  identifier: string;
  method: "email" | "phone" | "google";
  authenticatedAt: number;
};

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

declare global {
  var __didSessionStore: Map<string, SessionRecord> | undefined;
}

const sessionStore = globalThis.__didSessionStore ?? new Map<string, SessionRecord>();

if (!globalThis.__didSessionStore) globalThis.__didSessionStore = sessionStore;

function purgeExpired() {
  const now = Date.now();
  for (const [key, value] of sessionStore.entries()) {
    if (value.authenticatedAt + SESSION_TTL_MS < now) sessionStore.delete(key);
  }
}

export function createSession(identifier: string, method: "email" | "phone" | "google") {
  purgeExpired();
  const sessionToken = crypto.randomBytes(32).toString("hex");
  sessionStore.set(sessionToken, { identifier, method, authenticatedAt: Date.now() });
  return sessionToken;
}

export function getSession(sessionToken: string | undefined) {
  if (!sessionToken) return null;
  purgeExpired();
  return sessionStore.get(sessionToken) ?? null;
}

export function destroySession(sessionToken: string | undefined) {
  if (!sessionToken) return;
  sessionStore.delete(sessionToken);
}
