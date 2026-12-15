import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { parseRole, roleToString, type Role } from "./roles";

const COOKIE = "murojaat_admin";

function secret() {
  return process.env.ADMIN_PASSWORD || "murojaat-2026";
}

function sign(role: string) {
  return createHash("sha256").update(`murojaat:${secret()}:${role}`).digest("hex");
}

// The cookie holds the role and its signature, e.g. "agency:gas.<hash>".
export async function getRole(): Promise<Role | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const i = v.lastIndexOf(".");
  if (i < 0) return null;
  const role = v.slice(0, i);
  if (v.slice(i + 1) !== sign(role)) return null;
  return parseRole(role);
}

export async function isAdmin() {
  return (await getRole()) !== null;
}

async function setRole(r: Role) {
  const role = roleToString(r);
  (await cookies()).set(COOKIE, `${role}.${sign(role)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function login(password: string) {
  if (password !== secret()) return false;
  await setRole({ kind: "hokimiyat" });
  return true;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

// Demo mode: the jury picks a role in one click, no password.
// A production deployment would use staff authentication (e.g. OneID) instead.
export async function demoLogin(r: Role) {
  await setRole(r);
}
