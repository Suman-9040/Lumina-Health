import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { getStaffById } from "@/lib/db";
import type { Staff } from "@/lib/types";

export const SESSION_COOKIE = "lumina_session";
const SESSION_SECRET =
  process.env.AUTH_SECRET ?? "lumina-health-dev-secret-change-me";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    candidate.length === expected.length &&
    timingSafeEqual(candidate, expected)
  );
}

function sign(payload: string): string {
  return createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
}

export function createSessionToken(staffId: number): string {
  const expiry = Date.now() + SESSION_TTL_MS;
  const payload = `${staffId}.${expiry}`;
  const body = Buffer.from(payload).toString("base64url");
  return `${body}.${sign(payload)}`;
}

export function verifySessionToken(token: string): number | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  let payload: string;
  try {
    payload = Buffer.from(body, "base64url").toString("utf8");
  } catch {
    return null;
  }
  const expected = sign(payload);
  const provided = Buffer.from(sig);
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, Buffer.from(expected))
  ) {
    return null;
  }
  const [idStr, expStr] = payload.split(".");
  const id = Number(idStr);
  const exp = Number(expStr);
  if (!Number.isInteger(id) || !Number.isFinite(exp)) return null;
  if (Date.now() > exp) return null;
  return id;
}

export async function getSessionUser(): Promise<Staff | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = verifySessionToken(token);
  if (!id) return null;
  return getStaffById(id) ?? null;
}

export async function requireAuth(): Promise<Staff | null> {
  return getSessionUser();
}
