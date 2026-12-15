import { createHash } from "node:crypto";
import { isDemoMode } from "./auth";

/**
 * OneID (id.egov.uz) OAuth2 adapter.
 * When ONEID_CLIENT_ID is configured, callers can initiate standard OneID OAuth2;
 * in DEMO_MODE, citizens can opt into simulated OneID verification for Decree #341 testing.
 */
export function isOneIdConfigured(): boolean {
  return Boolean(process.env.ONEID_CLIENT_ID?.trim() && process.env.ONEID_CLIENT_SECRET?.trim());
}

export function hashOneIdSubject(subject: string): string {
  const salt = process.env.SESSION_SECRET || "murojaat-oneid-salt";
  return createHash("sha256").update(`${salt}:${subject.trim()}`).digest("hex").slice(0, 32);
}

export function resolveOneIdVerification(input: {
  verifiedOneId?: boolean;
  contact?: string | null;
}): { verified: boolean; hash: string | null } {
  if (!input.verifiedOneId) return { verified: false, hash: null };
  // In production without OAuth callback, require DEMO_MODE for simulated OneID toggle
  if (!isOneIdConfigured() && !isDemoMode()) {
    return { verified: false, hash: null };
  }
  const seed = input.contact?.trim() || `demo-citizen-${Date.now()}`;
  return { verified: true, hash: hashOneIdSubject(seed) };
}
