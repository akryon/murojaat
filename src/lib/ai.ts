import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES, CATEGORY_IDS, FERGANA_DISTRICTS, REGIONS, type Category, type Priority } from "./domain";

export type Analysis = {
  category: Category;
  priority: Priority;
  title_uz: string;
  title_ru: string;
  summary: string;
  confidence: number;
  source: "claude" | "rules";
  reason: string;
};

export type Candidate = { id: number; category: string; title_ru: string; summary: string; distance_m: number };

const MODEL = process.env.AI_MODEL || "claude-haiku-5-5";

function client() {
  const key = process.env.ANTHROPIC_API_KEY;
  return key ? new Anthropic({ apiKey: key, timeout: 25_000, maxRetries: 1 }) : null;
}

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const CATEGORY_GUIDE = CATEGORY_IDS.map(
  (c) => `- ${c}: ${CATEGORIES[c].name.ru} / ${CATEGORIES[c].name.uz} → ${CATEGORIES[c].agency.ru}`,
).join("\n");

const PLACES = FERGANA_DISTRICTS.map((d) => `${d.name.ru} (${d.name.uz})`).join("; ");
const REGION_LIST = REGIONS.map((d) => `${d.name.ru} (${d.name.uz})`).join("; ");

const SYSTEM = `Ты — диспетчер службы обращений граждан Республики Узбекистан. Пилот идёт в Ферганской области, но обращения принимаются со всей страны.
Города и районы Ферганской области: ${PLACES}.
Другие регионы: ${REGION_LIST}.
Внимание: Кува (Кувинский район, Quva) и Кувасай (город Кувасай, Quvasoy) — разные места примерно в 40 км друг от друга; Фергана (город) и Ферганский район тоже разные.
Место обращения определено по точке на карте и передаётся тебе отдельно — считай его верным. Не исправляй и не «уточняй» названия мест из текста, не подменяй одно место другим и не пиши, что адрес указан неполно, если район известен по карте.
Граждане пишут на узбекском (латиница или кириллица), русском или смешанно, часто с ошибками.
Твоя задача — разобрать обращение для очереди исполнителя.

Категории и ответственные органы:
${CATEGORY_GUIDE}

Приоритет:
- urgent: прямая угроза жизни или здоровью (запах газа, искрит проводка, прорыв трубы с затоплением, нет света у человека на медицинском оборудовании, покусали собаки);
- high: затронуто много людей или уязвимые люди (пожилые, дети, люди с инвалидностью), либо проблема длится больше недели;
- normal: остальное.
Не завышай приоритет без причины. Не выдумывай факты, которых нет в тексте.`;

const ANALYZE_TOOL: Anthropic.Tool = {
  name: "file_report",
  description: "Записать разбор обращения гражданина",
  input_schema: {
    type: "object",
    properties: {
      category: { type: "string", enum: CATEGORY_IDS },
      priority: { type: "string", enum: ["urgent", "high", "normal"] },
      title_uz: { type: "string", description: "Короткий заголовок проблемы на узбекском (латиница), до 60 символов" },
      title_ru: { type: "string", description: "Короткий заголовок проблемы на русском, до 60 символов" },
      summary: { type: "string", description: "1–2 предложения для исполнителя на русском: что, где (используй место по карте), кого затрагивает" },
      confidence: { type: "number", description: "Уверенность в категории от 0 до 1" },
      reason: { type: "string", description: "Почему такая категория и приоритет, одно предложение на русском" },
    },
    required: ["category", "priority", "title_uz", "title_ru", "summary", "confidence", "reason"],
  },
};

export async function analyzeReport(input: { text: string; photo?: string | null; address?: string | null; place?: string | null }): Promise<Analysis> {
  const c = client();
  if (c) {
    try {
      const content: Anthropic.ContentBlockParam[] = [];
      const img = input.photo?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (img) {
        content.push({
          type: "image",
          source: { type: "base64", media_type: img[1] as "image/jpeg", data: img[2] },
        });
      }
      content.push({
        type: "text",
        text: `Обращение гражданина:\n"""${input.text}"""\n${input.place ? `Место по точке на карте: ${input.place}.\n` : ""}${input.address ? `Адрес или ориентир, указанный жителем: ${input.address}\n` : ""}${img ? "К обращению приложено фото." : ""}`,
      });
      const res = await c.messages.create({
        model: MODEL,
        max_tokens: 600,
        system: SYSTEM,
        tools: [ANALYZE_TOOL],
        tool_choice: { type: "tool", name: ANALYZE_TOOL.name },
        messages: [{ role: "user", content }],
      });
      const block = res.content.find((b) => b.type === "tool_use");
      if (block && block.type === "tool_use") {
        const o = block.input as Omit<Analysis, "source">;
        if (CATEGORY_IDS.includes(o.category)) {
          return { ...o, confidence: Math.max(0, Math.min(1, Number(o.confidence) || 0.5)), source: "claude" };
        }
      }
    } catch (e) {
      console.error("[ai] analyze failed, falling back to rules:", e);
    }
  }
  return analyzeByRules(input.text);
}

// Picks the open issue this report duplicates, if any. Only candidates of a
// compatible category within a few hundred metres are passed in.
export async function findDuplicate(text: string, a: Analysis, candidates: Candidate[]): Promise<number | null> {
  if (candidates.length === 0) return null;
  const c = client();
  if (c) {
    try {
      const list = candidates
        .map((x) => `#${x.id} [${x.category}, ${Math.round(x.distance_m)} м] ${x.title_ru}. ${x.summary}`)
        .join("\n");
      const res = await c.messages.create({
        model: MODEL,
        max_tokens: 200,
        system:
          "Ты объединяешь дубликаты обращений граждан. Дубликат — это та же самая физическая проблема в том же месте (одна и та же яма, одна и та же авария, один и тот же дом). Похожая проблема в другом доме — не дубликат.",
        tools: [
          {
            name: "match",
            description: "Указать, какой открытой проблеме соответствует новое обращение",
            input_schema: {
              type: "object",
              properties: {
                issue_id: { type: ["integer", "null"], description: "id проблемы-дубликата или null, если это новая проблема" },
              },
              required: ["issue_id"],
            },
          },
        ],
        tool_choice: { type: "tool", name: "match" },
        messages: [
          {
            role: "user",
            content: `Новое обращение (${a.category}): "${text}"\n\nОткрытые проблемы рядом:\n${list}`,
          },
        ],
      });
      const block = res.content.find((b) => b.type === "tool_use");
      if (block && block.type === "tool_use") {
        const id = (block.input as { issue_id: number | null }).issue_id;
        return candidates.some((x) => x.id === id) ? id : null;
      }
    } catch (e) {
      console.error("[ai] duplicate check failed, falling back to rules:", e);
    }
  }
  const same = candidates.filter((x) => x.category === a.category && x.distance_m < 250);
  same.sort((p, q) => p.distance_m - q.distance_m);
  return same[0]?.id ?? null;
}

export async function writeDigest(facts: string): Promise<{ text: string; source: "claude" | "rules" }> {
  const c = client();
  if (c) {
    try {
      const res = await c.messages.create({
        model: MODEL,
        max_tokens: 500,
        system:
          "Ты аналитик городской службы обращений. Пиши по-русски, коротко и по делу, для руководителя хокимията. Только факты из данных, без выдуманных цифр. 3–4 пункта: что горит сейчас, где системная проблема, кто срывает сроки, что сделать сегодня. Без вступлений и без markdown-заголовков; каждый пункт с новой строки, начинается с «• ».",
        messages: [{ role: "user", content: facts }],
      });
      const t = res.content.find((b) => b.type === "text");
      if (t && t.type === "text") return { text: t.text.trim(), source: "claude" };
    } catch (e) {
      console.error("[ai] digest failed:", e);
    }
  }
  return { text: "", source: "rules" };
}

// ---------- rule-based fallback (works without an API key) ----------

const KEYWORDS: Record<Category, string[]> = {
  gas: ["gaz", "газ", "плит", "котёл", "котел"],
  electricity: ["svet", "свет", "elektr", "электр", "kuchlanish", "напряж", "transformator", "трансформ", "rozetka", "розетк", "провод", "sim "],
  water: ["suv", "вод", "quvur", "труб", "kran", "кран", "jo'mrak", "joʻmrak"],
  heating: ["isitish", "отоплен", "batareya", "батаре", "issiq suv", "горяч"],
  roads: ["chuqur", "ям", "yoʻl", "yo'l", "дорог", "асфальт", "trotuar", "тротуар", "svetofor", "светофор"],
  waste: ["chiqindi", "мусор", "axlat", "konteyner", "контейнер", "свалк"],
  lighting: ["chiroq", "фонар", "yoritish", "освещ", "qorongʻi", "qorong'i", "темн"],
  housing: ["lift", "лифт", "tom ", "крыш", "podyezd", "подъезд", "xujmsh", "тсж", "подвал"],
  other: [],
};

const URGENT = ["gaz hidi", "запах газа", "uchqun", "искр", "yorildi", "yorilgan", "прорыв", "прорвал", "kislorod", "кислород", "tishlab", "покусал", "yong'in", "yongʻin", "пожар", "yonib"];
const HIGH = ["bola", "дет", "ребён", "ребен", "keksa", "пожил", "бабушк", "nogiron", "инвалид", "hafta", "недел", "oy ", "месяц"];

function analyzeByRules(text: string): Analysis {
  const t = ` ${text.toLowerCase()} `;
  let best: Category = "other";
  let score = 0;
  for (const c of CATEGORY_IDS) {
    const s = KEYWORDS[c].reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (s > score) {
      score = s;
      best = c;
    }
  }
  const priority: Priority = URGENT.some((k) => t.includes(k)) ? "urgent" : HIGH.some((k) => t.includes(k)) ? "high" : "normal";
  return {
    category: best,
    priority,
    title_uz: CATEGORIES[best].name.uz,
    title_ru: CATEGORIES[best].name.ru,
    summary: text.trim().slice(0, 240),
    confidence: score === 0 ? 0.3 : Math.min(0.9, 0.5 + score * 0.15),
    source: "rules",
    reason: score === 0 ? "Ключевые слова не найдены, нужна ручная проверка" : "Определено по ключевым словам",
  };
}
