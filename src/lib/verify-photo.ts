import { CATEGORIES, type Category } from "./domain";
import {
  aiCircuitBreaker,
  callModelJson,
  extractErrorInfo,
  isProviderConfigured,
  parseModelList,
} from "./ai-providers";
import { readMedia } from "./media";

export type PhotoVerificationVerdict = "verified" | "suspicious" | "unverified";

export type PhotoVerificationResult = {
  verdict: PhotoVerificationVerdict;
  confidence: number;
  note: string;
  model: string;
};

const VERIFY_TIMEOUT_MS = 7_000;

const VERIFY_SYSTEM = `Ты — инспектор контроля качества работ коммунальных служб.
Тебе передаётся фото «после» выполненной работы (и описание проблемы).
Оцени, действительно ли фото выглядит как выполненный ремонт/уборка по указанной проблеме, или фото подозрительное (пустое, размытое, не по теме, проблема явно осталась нерешённой).
Не придумывай фактов. Если по фото невозможно уверенно судить — верни "unverified".
Верни строго JSON:
{
  "verdict": "verified | suspicious | unverified",
  "confidence": <число от 0 до 1>,
  "note": "<1 короткое предложение на русском, до 160 символов>"
}`;

async function resolveToDataUrl(photo: string | null | undefined): Promise<string | null> {
  if (!photo) return null;
  if (photo.startsWith("data:image/")) return photo;
  const m = photo.match(/^\/api\/media\/(m_[a-f0-9]{16,32})$/);
  if (!m) return null;
  try {
    const media = await readMedia(m[1]);
    if (!media) return null;
    return `data:${media.mime};base64,${media.buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function verifyResolutionPhoto(input: {
  beforePhoto?: string | null;
  afterPhoto: string;
  issueTitle: string;
  category: Category;
}): Promise<PhotoVerificationResult> {
  const afterDataUrl = await resolveToDataUrl(input.afterPhoto);
  if (!afterDataUrl) {
    return {
      verdict: "unverified",
      confidence: 0,
      note: "Фото сохранено без автоматической ИИ-проверки",
      model: "none",
    };
  }

  const models = parseModelList(process.env.AI_MODELS).filter(
    (m) => (m.provider === "anthropic" || m.provider === "gemini") && isProviderConfigured(m.provider),
  );

  if (models.length === 0) {
    return {
      verdict: "unverified",
      confidence: 0,
      note: "Vision AI не настроен — доступно для ручной проверки",
      model: "rules/local",
    };
  }

  const catName = CATEGORIES[input.category]?.name.ru ?? input.category;
  const userText = [
    `Проблема (${catName}): ${input.issueTitle}`,
    input.beforePhoto
      ? "К обращению было приложено фото «до»; ниже приложено фото «после» от исполнителя."
      : "Ниже приложено фото «после» от исполнителя.",
    "Проверь, подтверждает ли фото «после» выполнение работ.",
  ].join("\n");

  for (const spec of models) {
    if (aiCircuitBreaker.isOpen(spec.raw)) continue;
    try {
      const raw = await callModelJson({
        spec,
        system: VERIFY_SYSTEM,
        userText,
        imageDataUrl: afterDataUrl,
        timeoutMs: VERIFY_TIMEOUT_MS,
        maxTokens: 220,
      });

      if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
        const obj = raw as Record<string, unknown>;
        const v = obj.verdict;
        if (v === "verified" || v === "suspicious" || v === "unverified") {
          const conf = typeof obj.confidence === "number" && Number.isFinite(obj.confidence)
            ? Math.max(0, Math.min(1, obj.confidence))
            : 0.6;
          const note =
            typeof obj.note === "string" && obj.note.trim()
              ? obj.note.trim().slice(0, 160)
              : v === "verified"
                ? "Фото соответствует закрытию проблемы"
                : v === "suspicious"
                  ? "Фото требует проверки диспетчером"
                  : "Недостаточно данных для оценки";
          aiCircuitBreaker.recordSuccess(spec.raw);
          return { verdict: v, confidence: conf, note, model: spec.raw };
        }
      }
      aiCircuitBreaker.recordFailure(spec.raw, false);
    } catch (err) {
      const info = extractErrorInfo(err);
      aiCircuitBreaker.recordFailure(spec.raw, info.fatal);
    }
  }

  return {
    verdict: "unverified",
    confidence: 0,
    note: "Vision AI временно недоступен — фото сохранено",
    model: "rules/local",
  };
}
