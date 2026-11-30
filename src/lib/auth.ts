import { cookies } from "next/headers";
import { createHash } from "node:crypto";

const COOKIE = "murojaat_admin";

function token() {
  const pw = process.env.ADMIN_PASSWORD || "murojaat-2026";
  return createHash("sha256").update(`murojaat:${pw}`).digest("hex");
}

export async function isAdmin() {
  return (await cookies()).get(COOKIE)?.value === token();
}

export async function login(password: string) {
  const pw = process.env.ADMIN_PASSWORD || "murojaat-2026";
  if (password !== pw) return false;
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return true;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

// Demo mode: the jury enters the agency panel in one click, no password.
// A production deployment would use staff authentication (e.g. OneID) instead.
export async function demoLogin() {
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}
