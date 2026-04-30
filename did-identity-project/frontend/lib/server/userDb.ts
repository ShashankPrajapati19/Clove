import Datastore from "@seald-io/nedb";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

export type AuthUser = {
  _id?: string;
  email?: string;
  phone?: string;
  provider: "email" | "phone" | "google";
  passwordHash?: string;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
};

declare global {
  var __didUserDb: Datastore<AuthUser> | undefined;
}

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const isNextBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

const db =
  globalThis.__didUserDb ??
  new Datastore<AuthUser>({
    inMemoryOnly: isNextBuildPhase,
    filename: isNextBuildPhase ? undefined : path.join(dataDir, "users.db"),
    autoload: true,
  });

if (!globalThis.__didUserDb) globalThis.__didUserDb = db;

db.ensureIndex({ fieldName: "email", sparse: true, unique: true });
db.ensureIndex({ fieldName: "phone", sparse: true, unique: true });

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (/^\d{10}$/.test(digits)) return `+91${digits}`;
  if (/^91\d{10}$/.test(digits)) return `+${digits}`;
  return phone.trim();
}

export async function findUserByIdentifier(identifier: string) {
  const key = identifier.trim();
  if (key.includes("@")) {
    return await new Promise<AuthUser | null>((resolve, reject) => {
      db.findOne({ email: normalizeEmail(key), isActive: true }, (err, doc) => {
        if (err) reject(err);
        else resolve(doc ?? null);
      });
    });
  }

  const phone = normalizePhone(key);
  return await new Promise<AuthUser | null>((resolve, reject) => {
    db.findOne({ phone, isActive: true }, (err, doc) => {
      if (err) reject(err);
      else resolve(doc ?? null);
    });
  });
}

export async function verifyUserPassword(user: AuthUser, password: string) {
  if (!user.passwordHash) return false;
  return bcrypt.compare(password, user.passwordHash);
}

export async function findGoogleUserByEmail(email: string) {
  return await new Promise<AuthUser | null>((resolve, reject) => {
    db.findOne({ email: normalizeEmail(email), provider: "google", isActive: true }, (err, doc) => {
      if (err) reject(err);
      else resolve(doc ?? null);
    });
  });
}

export async function createUser(input: {
  email?: string;
  phone?: string;
  provider: "email" | "phone" | "google";
  password?: string;
}) {
  const passwordHash =
    input.provider === "google" ? undefined : await bcrypt.hash((input.password ?? "").trim(), 12);

  const payload: AuthUser = {
    email: input.email ? normalizeEmail(input.email) : undefined,
    phone: input.phone ? normalizePhone(input.phone) : undefined,
    provider: input.provider,
    passwordHash,
    isActive: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  return await new Promise<AuthUser>((resolve, reject) => {
    db.insert(payload, (err, newDoc) => {
      if (err) reject(err);
      else resolve(newDoc);
    });
  });
}
