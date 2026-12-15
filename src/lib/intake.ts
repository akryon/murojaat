import type { Analysis } from "./ai";
import { isWithinUzbekistan, normalizeUzPhone, parseLang, type Channel } from "./domain";
import { MediaValidationError, saveMedia } from "./media";
import { resolveOneIdVerification } from "./oneid";
import { createReport } from "./queries";

export type IntakeInput = {
  channel: Channel;
  text: string;
  lat: number;
  lng: number;
  lang?: string;
  address?: string | null;
  contact?: string | null;
  photo?: string | null;
  verifiedOneId?: boolean;
};

export type IntakeResult =
  | {
      ok: true;
      code: string;
      issueId: number;
      merged: boolean;
      reportCount: number;
      analysis: Analysis;
    }
  | {
      ok: false;
      error: "text" | "place" | "contact" | "photo" | "server";
      status: number;
      detail?: string;
    };

export async function intakeReport(input: IntakeInput): Promise<IntakeResult> {
  const text = String(input.text ?? "").trim();
  const minLen = input.channel === "web" ? 15 : 10;
  if (text.length < minLen || text.length > 2000) {
    return { ok: false, error: "text", status: 422 };
  }

  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!isWithinUzbekistan(lat, lng)) {
    return { ok: false, error: "place", status: 422 };
  }

  const lang = parseLang(input.lang);
  const address = input.address ? String(input.address).trim().slice(0, 200) || null : null;
  // The website requires a phone number so the service can call back; other channels keep theirs optional.
  let contact = input.contact ? String(input.contact).trim().slice(0, 80) || null : null;
  if (input.channel === "web") {
    const phone = normalizeUzPhone(contact);
    if (!phone) return { ok: false, error: "contact", status: 422 };
    contact = phone;
  }

  let photoUrl: string | null = null;
  let mediaId: string | null = null;
  let photoForAi: string | null = null;

  if (typeof input.photo === "string" && input.photo.trim().length > 0) {
    const raw = input.photo.trim();
    if (raw.startsWith("data:image/")) {
      try {
        const saved = await saveMedia(raw);
        photoUrl = saved.url;
        mediaId = saved.id;
        photoForAi = raw;
      } catch (err) {
        if (err instanceof MediaValidationError) {
          return { ok: false, error: "photo", status: 422, detail: err.code };
        }
        return { ok: false, error: "photo", status: 422 };
      }
    } else {
      return { ok: false, error: "photo", status: 422, detail: "invalid_format" };
    }
  }

  const oneId = resolveOneIdVerification({ verifiedOneId: input.verifiedOneId, contact });

  try {
    const res = await createReport({
      text,
      lang,
      lat,
      lng,
      address,
      contact,
      photo: photoUrl,
      mediaId,
      photoForAi,
      channel: input.channel,
      verifiedOneId: oneId.verified,
      oneIdHash: oneId.hash,
    });
    return {
      ok: true,
      code: res.code,
      issueId: res.issueId,
      merged: res.merged,
      reportCount: res.reportCount,
      analysis: res.analysis,
    };
  } catch (err) {
    console.error("[intake] createReport failed:", err);
    return { ok: false, error: "server", status: 500 };
  }
}
