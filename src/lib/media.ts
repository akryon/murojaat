import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSql, markPgFailed, ready } from "./db";
import { getStorageDir } from "./json-store";

export const MAX_MEDIA_BYTES = Math.floor(2.5 * 1024 * 1024); // 2.5 MB raw

export type AllowedMime = "image/jpeg" | "image/png" | "image/webp";

export type MagicResult =
  | { ok: true; mime: AllowedMime; ext: "jpg" | "png" | "webp" }
  | { ok: false; error: "empty" | "too_large" | "invalid_magic" };

export class MediaValidationError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "MediaValidationError";
    this.code = code;
  }
}

export function validateImageBuffer(buf: Buffer): MagicResult {
  if (!buf || buf.length === 0) return { ok: false, error: "empty" };
  if (buf.length > MAX_MEDIA_BYTES) return { ok: false, error: "too_large" };

  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ok: true, mime: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ok: true, mime: "image/png", ext: "png" };
  }
  // WebP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ok: true, mime: "image/webp", ext: "webp" };
  }

  return { ok: false, error: "invalid_magic" };
}

export function decodeDataUrlToBuffer(dataUrl: string): Buffer | null {
  const m = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!m) return null;
  try {
    return Buffer.from(m[1].replace(/\s+/g, ""), "base64");
  } catch {
    return null;
  }
}

export function getUploadsDir(): string {
  return path.join(getStorageDir(), "uploads");
}

const SAFE_ID_RE = /^[a-f0-9]{16,40}\.(jpg|png|webp)$/;

export function isValidMediaId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

export type SavedMedia = {
  id: string;
  url: string;
  mime: AllowedMime;
  size: number;
};

export async function saveMedia(input: string | Buffer): Promise<SavedMedia> {
  const buf = typeof input === "string" ? decodeDataUrlToBuffer(input) : input;
  if (!buf) {
    throw new MediaValidationError("invalid_data_url", "Invalid base64 image data URL");
  }
  const check = validateImageBuffer(buf);
  if (!check.ok) {
    throw new MediaValidationError(check.error, `Image validation failed: ${check.error}`);
  }

  const id = `${randomBytes(12).toString("hex")}.${check.ext}`;
  const uploadsDir = getUploadsDir();
  fs.mkdirSync(uploadsDir, { recursive: true });
  const filePath = path.join(uploadsDir, id);
  fs.writeFileSync(filePath, buf);

  // Dual-write to Postgres media table when Postgres is available
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        await client`
          insert into media (id, mime, size_bytes, data_base64)
          values (${id}, ${check.mime}, ${buf.length}, ${buf.toString("base64")})
          on conflict (id) do nothing`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  // Optional Vercel Blob replication (best-effort)
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (blobToken) {
    try {
      await fetch(`https://blob.vercel-storage.com/murojaat/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${blobToken}`,
          "Content-Type": check.mime,
          "x-add-random-suffix": "0",
        },
        body: new Uint8Array(buf),
        signal: AbortSignal.timeout(5000),
      });
    } catch (err) {
      console.warn("[media] optional Vercel Blob upload failed:", err instanceof Error ? err.message : err);
    }
  }

  return {
    id,
    url: `/api/media/${id}`,
    mime: check.mime,
    size: buf.length,
  };
}

export async function readMedia(id: string): Promise<{ buffer: Buffer; mime: AllowedMime } | null> {
  if (!isValidMediaId(id)) return null;

  // 1. Local disk cache
  const filePath = path.join(getUploadsDir(), id);
  if (fs.existsSync(filePath)) {
    try {
      const buffer = fs.readFileSync(filePath);
      const check = validateImageBuffer(buffer);
      if (check.ok) return { buffer, mime: check.mime };
    } catch {
      // fall through to Postgres / Blob
    }
  }

  // 2. Postgres media table (warms disk cache on hit)
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [row] = await client<{ mime: string; data_base64: string }[]>`
          select mime, data_base64 from media where id = ${id}`;
        if (row) {
          const buffer = Buffer.from(row.data_base64, "base64");
          const check = validateImageBuffer(buffer);
          if (check.ok) {
            try {
              fs.mkdirSync(getUploadsDir(), { recursive: true });
              fs.writeFileSync(filePath, buffer);
            } catch {
              // ignore disk cache warm failure
            }
            return { buffer, mime: check.mime };
          }
        }
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  return null;
}
