import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { CATEGORY_IDS, type Category, type Role } from "./domain";

const COOKIE = "murojaat_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

export type Session = {
  role: Role;
  username: string;
  exp: number;
  /** Set only for role "agency": the service this login belongs to. */
  agency?: Category;
};

export type DemoCredential = {
  role: Role;
  username: string;
  password: string;
  agency?: Category;
};

function getSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const fallback = process.env.ADMIN_PASSWORD?.trim() || "murojaat-2026";
  return `murojaat-session-v2:${fallback}`;
}

function getAccounts(): DemoCredential[] {
  return [
    {
      role: "dispatcher",
      username: "dispatcher",
      password: process.env.DISPATCHER_PASSWORD?.trim() || "disp-2026",
    },
    {
      role: "leader",
      username: "leader",
      password: process.env.LEADER_PASSWORD?.trim() || "hokim-2026",
    },
    {
      role: "admin",
      username: "admin",
      password: process.env.ADMIN_PASSWORD?.trim() || "murojaat-2026",
    },
    // One login per service: it sees and works only on problems handed to it.
    ...CATEGORY_IDS.map((c) => ({
      role: "agency" as const,
      username: c,
      password: process.env.AGENCY_PASSWORD?.trim() || `${c}-2026`,
      agency: c,
    })),
  ];
}

function safeEqualString(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function signSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): Session | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return null;

  const expected = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  if (!safeEqualString(sig, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<Session>;
    if (
      (parsed.role !== "dispatcher" &&
        parsed.role !== "leader" &&
        parsed.role !== "admin" &&
        parsed.role !== "agency") ||
      typeof parsed.username !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.role === "agency" && !(parsed.agency && CATEGORY_IDS.includes(parsed.agency))) return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return {
      role: parsed.role,
      username: parsed.username,
      exp: parsed.exp,
      ...(parsed.role === "agency" ? { agency: parsed.agency } : {}),
    };
  } catch {
    return null;
  }
}

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE !== "false";
}

export function getDemoCredentials(): DemoCredential[] {
  if (!isDemoMode()) return [];
  return getAccounts();
}

export async function getSession(): Promise<Session | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  return verifySessionToken(raw);
}

export async function isAdmin(): Promise<boolean> {
  const s = await getSession();
  return s?.role === "admin";
}

export async function hasRole(...roles: Role[]): Promise<boolean> {
  const s = await getSession();
  return Boolean(s && roles.includes(s.role));
}

export async function loginWithCredentials(username: string, password: string): Promise<Session | null> {
  const u = username.trim().toLowerCase();
  const account = getAccounts().find((a) => a.username === u);
  if (!account) return null;
  if (!safeEqualString(password, account.password)) return null;

  const session: Session = {
    role: account.role,
    username: account.username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    ...(account.agency ? { agency: account.agency } : {}),
  };
  (await cookies()).set(COOKIE, signSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
  return session;
}

export async function logout(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
