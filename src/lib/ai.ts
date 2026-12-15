import {
  CATEGORIES,
  CATEGORY_IDS,
  FERGANA_DISTRICTS,
  OTHER_REGIONS,
  type Category,
  type Priority,
} from "@/lib/domain";
import {
  aiCircuitBreaker,
  callModelJson,
  callModelText,
  configuredProviders,
  extractErrorInfo,
  isProviderConfigured,
  parseModelList,
} from "./ai-providers";
import { analyzeByRules, findDuplicateByRules } from "./rules-classifier";

export type Analysis = {
  category: Category;
  secondary_category?: Category | null;
  priority: Priority;
  title_uz: string;
  title_ru: string;
  summary: string;
  confidence: number;
  source: "ai" | "rules";
  model: string;
  reason: string;
};

export type Candidate = {
  id: number;
  category: string;
  title_ru: string;
  summary: string;
  distance_m: number;
};

const REPORT_TIMEOUT_MS = 8_000;
const DIGEST_TIMEOUT_MS = 6_000;

const VALID_PRIORITIES = new Set<Priority>(["urgent", "high", "normal"]);
const VALID_CATEGORIES = new Set<string>(CATEGORY_IDS);

const CATEGORY_GUIDE = CATEGORY_IDS.map(
  (c) => `- ${c}: ${CATEGORIES[c].name.ru} / ${CATEGORIES[c].name.uz} -> ${CATEGORIES[c].agency.ru}`,
).join("\n");

const FERGANA_PLACES = FERGANA_DISTRICTS.map((d) => `${d.name.ru} (${d.name.uz})`).join("; ");
const OTHER_REGION_PLACES = OTHER_REGIONS.map((r) => `${r.name.ru} (${r.name.uz})`).join("; ");

const ANALYZE_SYSTEM = `Ты — диспетчер службы обращений граждан Республики Узбекистан. Обращения принимаются со всей страны.

География:
- 19 городов и районов Ферганской области: ${FERGANA_PLACES}.
- 13 остальных регионов Узбекистана: ${OTHER_REGION_PLACES}.

Важные географические различия (не путай!):
- Quva (Кувинский р-н) и Quvasoy (г. Кувасай) — разные места примерно в 40 км друг от друга.
- Fargʻona shahri (г. Фергана) и Fargʻona tumani (Ферганский р-н) — разные административные единицы.
- Toshkent shahri (г. Ташкент) и Toshkent viloyati (Ташкентская обл.: Chirchiq, Angren, Olmaliq и др.) — разные регионы.
- Регионы страны: Samarqand, Buxoro, Andijon, Namangan, Qoraqalpogʻiston (Nukus, Beruniy, Qoʻngʻirot, Moʻynoq) и остальные области — НЕ добавляй «Ферганская область» к обращениям из других регионов.

Место обращения определено по точке на карте и передаётся тебе в поле «Место по точке на карте» уже в точном формате — доверяй ему, не заменяй одно место другим и не дописывай область поверх другого региона.

Языки и диалекты:
Граждане пишут на новом узбекском латинском алфавите 2026 года (Ö/ö, Ğ/ğ, Ş/ş, Ç/ç — например, köça, çiroq, çiqindi, yöl, Farğona), классической узбекской латинице (Oʻ, Gʻ, Sh, Ch — с разными апострофами или без них), узбекской кириллице, русском или смешанном языке (суржик), с опечатками и региональными разговорными словами (Фергана, Ташкент, Хорезм, Самарканд, Бухара, Каракалпакстан, юг: svet, tok, chiroq, suv, gaz, dom, podyezd, axlat, chuqur, kotyol и т. д.). Понимай смысл независимо от алфавита, стиля и акцента.

Категории и ответственные службы:
${CATEGORY_GUIDE}

Приоритет:
- urgent: прямая угроза жизни или здоровью (запах/утечка газа, искрит проводка или оборван провод, прорыв трубы с затоплением, пожар/дым, нет света у человека на кислородном/медицинском оборудовании, нападение собак, обрушение);
- high: затронуто много жителей или уязвимые группы (дети, пожилые, люди с инвалидностью, школы/детсады), либо проблема длится неделю и дольше;
- normal: остальные случаи.

Правила против галлюцинаций:
- НИКОГДА не выдумывай названия улиц, номера домов/квартир, количество пострадавших или факты, которых нет в тексте обращения или на фото.
- Не завышай приоритет без оснований в тексте.
- Если текст расплывчатый, слишком короткий или неоднозначный — снизь confidence ниже 0.7, чтобы диспетчер проверил обращение вручную.

Верни строго один JSON-объект со всеми полями:
{
  "category": "<основная категория из: ${CATEGORY_IDS.join(" | ")}>",
  "secondary_category": "<дополнительная категория из списка или null, ТОЛЬКО если в тексте явно указаны две разные службы, например отопление + домофон или газ + свет>",
  "priority": "urgent | high | normal",
  "title_uz": "<краткий заголовок на стандартной узбекской латинице (Oʻ, Gʻ, Sh, Ch), до 80 символов>",
  "title_ru": "<краткий заголовок на русском, до 80 символов>",
  "summary": "<1-2 предложения на русском для исполнителя: что случилось, где (используй переданное место), кого затрагивает; до 320 символов>",
  "confidence": <число от 0 до 1>,
  "reason": "<почему выбрана категория и приоритет, 1 предложение на русском, до 200 символов>"
}`;

const DUPLICATE_SYSTEM = `Ты объединяешь дубликаты обращений граждан в Республике Узбекистан.
Дубликат — это та же самая физическая проблема в том же месте (та же авария, та же яма, тот же дом/подъезд). Похожая проблема в другом доме или на другой улице — НЕ дубликат.
Проблемы разных служб или разных бытовых тем (интернет, транспорт, газ, свет, вода, отопление, мусор, дороги и т.д.) НИКОГДА не являются дубликатами, даже если поданы рядом: жалоба на интернет не дубликат жалобы на мусор, жалоба на газ не дубликат жалобы на свет.
При малейшем сомнении верни {"issue_id": null}.
Верни строго один JSON-объект: {"issue_id": <целое число id из списка кандидатов или null>}.`;

const DIGEST_SYSTEM = `Ты аналитик службы обращений граждан Республики Узбекистан.
Пиши коротко и по делу для руководителя хокимията. Используй ТОЛЬКО факты и цифры из входных данных, ничего не выдумывай.
3-4 пункта: что критично сейчас, где системный рост, где просрочки, что сделать сегодня.
Без вступлений и без markdown-заголовков; каждый пункт с новой строки, начинается с «• ».`;

function nonEmptyTrimmed(val: unknown, maxLen: number): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

/**
 * Strictly validates raw LLM JSON output before accepting it into the domain.
 * Returns null if any required field is missing, invalid, or hallucinated.
 */
export function validateAnalysis(raw: unknown, model: string): Analysis | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.category !== "string" || !VALID_CATEGORIES.has(obj.category)) {
    return null;
  }
  if (typeof obj.priority !== "string" || !VALID_PRIORITIES.has(obj.priority as Priority)) {
    return null;
  }

  const title_uz = nonEmptyTrimmed(obj.title_uz, 80);
  const title_ru = nonEmptyTrimmed(obj.title_ru, 80);
  const summary = nonEmptyTrimmed(obj.summary, 320);
  const reason = nonEmptyTrimmed(obj.reason, 200);
  if (!title_uz || !title_ru || !summary || !reason) {
    return null;
  }

  let confNum: number;
  if (typeof obj.confidence === "number" && Number.isFinite(obj.confidence)) {
    confNum = obj.confidence;
  } else if (typeof obj.confidence === "string" && obj.confidence.trim() !== "") {
    confNum = Number(obj.confidence);
    if (!Number.isFinite(confNum)) return null;
  } else {
    return null;
  }

  const confidence = Math.round(Math.max(0, Math.min(1, confNum)) * 100) / 100;
  const secondaryRaw = obj.secondary_category;
  const secondary_category: Category | null =
    typeof secondaryRaw === "string" &&
    VALID_CATEGORIES.has(secondaryRaw) &&
    secondaryRaw !== obj.category &&
    secondaryRaw !== "other"
      ? (secondaryRaw as Category)
      : null;

  return {
    category: obj.category as Category,
    secondary_category,
    priority: obj.priority as Priority,
    title_uz,
    title_ru,
    summary,
    confidence,
    source: "ai",
    model,
    reason,
  };
}

export function aiEnabled(): boolean {
  const models = parseModelList(process.env.AI_MODELS);
  return models.some((spec) => spec.provider !== "rules" && isProviderConfigured(spec.provider));
}

export function aiStatus(): {
  models: string[];
  configuredProviders: string[];
  circuits: Record<string, { state: string; failures: number; openUntil: number | null }>;
} {
  return {
    models: parseModelList(process.env.AI_MODELS).map((s) => s.raw),
    configuredProviders: configuredProviders(),
    circuits: aiCircuitBreaker.snapshot(),
  };
}

export async function analyzeReport(input: {
  text: string;
  photo?: string | null;
  address?: string | null;
  place?: string | null;
  overDailyLimit?: boolean;
}): Promise<Analysis> {
  if (input.overDailyLimit) {
    return analyzeByRules(input.text, input.place);
  }

  const models = parseModelList(process.env.AI_MODELS);
  const hasPhoto = Boolean(input.photo?.startsWith("data:image/"));

  const userLines = [`Обращение гражданина:\n"""${input.text}"""`];
  if (input.place) {
    userLines.push(`Место по точке на карте: ${input.place}.`);
  }
  if (input.address) {
    userLines.push(`Адрес или ориентир, указанный жителем: ${input.address}`);
  }
  if (hasPhoto) {
    userLines.push("К обращению приложено фото.");
  }
  const userText = userLines.join("\n");

  for (const spec of models) {
    if (spec.provider === "rules") {
      return analyzeByRules(input.text, input.place);
    }
    if (!isProviderConfigured(spec.provider)) {
      continue;
    }
    if (aiCircuitBreaker.isOpen(spec.raw)) {
      continue;
    }

    try {
      const raw = await callModelJson({
        spec,
        system: ANALYZE_SYSTEM,
        userText,
        imageDataUrl: input.photo,
        timeoutMs: REPORT_TIMEOUT_MS,
        maxTokens: 600,
      });
      const validated = validateAnalysis(raw, spec.raw);
      if (validated) {
        aiCircuitBreaker.recordSuccess(spec.raw);
        return validated;
      }
      aiCircuitBreaker.recordFailure(spec.raw, false);
      console.warn(`[ai] ${spec.raw} returned invalid analysis schema, cascading`);
    } catch (err) {
      const info = extractErrorInfo(err);
      aiCircuitBreaker.recordFailure(spec.raw, info.fatal);
      console.warn(`[ai] ${spec.raw} analyze failed (${info.status ?? "err"}): ${info.message}`);
    }
  }

  return analyzeByRules(input.text, input.place);
}

export async function findDuplicate(
  text: string,
  a: Analysis,
  candidates: Candidate[],
  opts?: { overDailyLimit?: boolean },
): Promise<number | null> {
  // Only a problem of the same service can be a duplicate.
  const sameCategory = candidates.filter((c) => c.category === a.category);
  if (sameCategory.length === 0) return null;
  if (opts?.overDailyLimit) {
    return findDuplicateByRules(a.category, sameCategory);
  }

  const models = parseModelList(process.env.AI_MODELS);
  const list = sameCategory
    .map((x) => `#${x.id} [${x.category}, ${Math.round(x.distance_m)} м] ${x.title_ru}. ${x.summary}`)
    .join("\n");
  const userText = `Новое обращение (${a.category}): "${text}"\n\nОткрытые проблемы рядом:\n${list}`;

  for (const spec of models) {
    if (spec.provider === "rules") {
      return findDuplicateByRules(a.category, sameCategory);
    }
    if (!isProviderConfigured(spec.provider)) {
      continue;
    }
    if (aiCircuitBreaker.isOpen(spec.raw)) {
      continue;
    }

    try {
      const raw = await callModelJson({
        spec,
        system: DUPLICATE_SYSTEM,
        userText,
        timeoutMs: REPORT_TIMEOUT_MS,
        maxTokens: 200,
      });

      if (typeof raw === "object" && raw !== null && "issue_id" in raw) {
        const id = (raw as { issue_id: unknown }).issue_id;
        if (id === null) {
          aiCircuitBreaker.recordSuccess(spec.raw);
          return null;
        }
        if (typeof id === "number" && Number.isInteger(id)) {
          aiCircuitBreaker.recordSuccess(spec.raw);
          // Never accept a match outside the same-category list, whatever the model says.
          return sameCategory.some((c) => c.id === id) ? id : null;
        }
      }

      aiCircuitBreaker.recordFailure(spec.raw, false);
      console.warn(`[ai] ${spec.raw} returned invalid duplicate schema, cascading`);
    } catch (err) {
      const info = extractErrorInfo(err);
      aiCircuitBreaker.recordFailure(spec.raw, info.fatal);
      console.warn(`[ai] ${spec.raw} duplicate check failed (${info.status ?? "err"}): ${info.message}`);
    }
  }

  return findDuplicateByRules(a.category, sameCategory);
}

export async function writeDigest(
  facts: string,
  opts?: { overDailyLimit?: boolean },
): Promise<{ text: string; source: "ai" | "rules"; model: string }> {
  if (opts?.overDailyLimit) {
    return { text: "", source: "rules", model: "rules/local" };
  }

  const models = parseModelList(process.env.AI_MODELS);

  for (const spec of models) {
    if (spec.provider === "rules") {
      return { text: "", source: "rules", model: "rules/local" };
    }
    if (!isProviderConfigured(spec.provider)) {
      continue;
    }
    if (aiCircuitBreaker.isOpen(spec.raw)) {
      continue;
    }

    try {
      const text = await callModelText({
        spec,
        system: DIGEST_SYSTEM,
        userText: facts,
        timeoutMs: DIGEST_TIMEOUT_MS,
        maxTokens: 500,
      });
      if (text.trim()) {
        aiCircuitBreaker.recordSuccess(spec.raw);
        return { text: text.trim(), source: "ai", model: spec.raw };
      }
      aiCircuitBreaker.recordFailure(spec.raw, false);
    } catch (err) {
      const info = extractErrorInfo(err);
      aiCircuitBreaker.recordFailure(spec.raw, info.fatal);
      console.warn(`[ai] ${spec.raw} digest failed (${info.status ?? "err"}): ${info.message}`);
    }
  }

  return { text: "", source: "rules", model: "rules/local" };
}
