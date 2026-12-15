// Transliteration helpers between Classic Uzbek Latin (Oʻ, Gʻ, Sh, Ch)
// and the 2026 Official New Uzbek Latin alphabet (Ö/ö, Ğ/ğ, Ş/ş, Ç/ç).
// Preserves `ʼ` (tutuq belgisi), `ng`, `sʼh`/`s'h`, tracking codes, URLs, and tech/brand tokens.

const PROTECTED_RE =
  /https?:\/\/\S+|\/(?:api|track|admin)\/\S+|\bMJ-[A-Z0-9]+\b|\b(?:Postgres|JSON|Telegram|Vercel|Claude|Gemini|Groq|OpenRouter|SLA|MVP|QR|HTTP|API|WebP|PNG|JPEG|Fallback|anthropic|rules\/local|demo\/classifier)\b/gi;

export function toNewUzbekLatin(text: string): string {
  if (!text) return text;

  const saved: string[] = [];
  const masked = text.replace(PROTECTED_RE, (match) => {
    const idx = saved.length;
    saved.push(match);
    return `\u0000P${idx}\u0000`;
  });

  // 1. Oʻ/oʻ and Gʻ/gʻ (including straight/left curly apostrophes; intentionally NOT U+02BC `ʼ` tutuq belgisi)
  // 2. Sh/SH/sh -> Ş/ş and Ch/CH/ch -> Ç/ç (sʼh / s'h naturally skipped because apostrophe separates s and h)
  const converted = masked
    .replace(/O(?:ʻ|'|‘)/g, "Ö")
    .replace(/o(?:ʻ|'|‘)/g, "ö")
    .replace(/G(?:ʻ|'|‘)/g, "Ğ")
    .replace(/g(?:ʻ|'|‘)/g, "ğ")
    .replace(/S[Hh]/g, "Ş")
    .replace(/sh/g, "ş")
    .replace(/C[Hh]/g, "Ç")
    .replace(/ch/g, "ç");

  if (saved.length === 0) return converted;
  return converted.replace(/\u0000P(\d+)\u0000/g, (_, idx) => saved[Number(idx)] ?? "");
}

export function toClassicUzbekLatin(text: string): string {
  if (!text) return text;
  return text
    .replace(/[ÖŌÕ]/g, "Oʻ")
    .replace(/[öōõ]/g, "oʻ")
    .replace(/[ĞḠ]/g, "Gʻ")
    .replace(/[ğḡ]/g, "gʻ")
    .replace(/(?<=[A-ZÖĞŞÇ])Ş|Ş(?=[A-ZÖĞŞÇ])/g, "SH")
    .replace(/Ş/g, "Sh")
    .replace(/ş/g, "sh")
    .replace(/(?<=[A-ZÖĞŞÇ])Ç|Ç(?=[A-ZÖĞŞÇ])/g, "CH")
    .replace(/Ç/g, "Ch")
    .replace(/ç/g, "ch");
}
