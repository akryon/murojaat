import { getSql, markPgFailed, ready } from "./db";
import {
  categoryStats,
  districtStats,
  isOverDailyAiLimit,
  listIssues,
  recordAiUsage,
} from "./queries";
import { writeDigest, aiEnabled } from "./ai";
import { CATEGORIES, districtName, OPEN_STATUSES, pickLang, type Category, type Lang } from "./domain";
import { toNewUzbekLatin } from "./uz-script";
import { jsonGetDigest, jsonSetDigest, mirrorSetDigest, type StoredDigest } from "./json-store";

const DIGEST_TTL_MS = 10 * 60_000;

export type DigestResult = {
  lines: string[];
  source: "ai" | "rules";
  model: string;
  generatedAt: string;
};

async function readCachedDigest(lang: Lang): Promise<StoredDigest | null> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [row] = await client<{
          lang: string;
          lines: string[];
          source: string;
          model: string;
          generated_at: Date;
        }[]>`select lang, lines, source, model, generated_at from digest_cache where lang = ${lang}`;
        if (row && Array.isArray(row.lines) && row.lines.length > 0) {
          return {
            lang,
            lines: row.lines.map(String),
            source: row.source === "ai" || row.source === "claude" ? "ai" : "rules",
            model: row.model || "rules/local",
            generated_at: row.generated_at.toISOString(),
          };
        }
      } catch (err) {
        markPgFailed(err);
      }
    }
  }
  return jsonGetDigest(lang);
}

async function writeCachedDigest(entry: StoredDigest): Promise<void> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        await client`
          insert into digest_cache (lang, lines, source, model, generated_at)
          values (${entry.lang}, ${client.json(entry.lines as never)}, ${entry.source}, ${entry.model}, ${new Date(entry.generated_at)})
          on conflict (lang) do update set
            lines = excluded.lines,
            source = excluded.source,
            model = excluded.model,
            generated_at = excluded.generated_at`;
        mirrorSetDigest(entry);
        return;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }
  jsonSetDigest(entry);
}

export async function dailyDigest(lang: Lang): Promise<DigestResult> {
  if (lang === "uz_new") {
    const base = await dailyDigest("uz");
    return {
      ...base,
      lines: base.lines.map(toNewUzbekLatin),
    };
  }

  const cached = await readCachedDigest(lang);
  if (cached && Date.now() - new Date(cached.generated_at).getTime() < DIGEST_TTL_MS) {
    return {
      lines: cached.lines,
      source: cached.source,
      model: cached.model,
      generatedAt: cached.generated_at,
    };
  }

  const openIssues = await listIssues({ status: "open" });
  const nowMs = Date.now();
  const urgentCount = openIssues.filter((i) => i.priority === "urgent" && OPEN_STATUSES.includes(i.status)).length;
  const top = [...openIssues].sort((a, b) => b.report_count - a.report_count)[0];
  const lateIssues = openIssues.filter((i) => i.due_at.getTime() < nowMs);
  const lateReports = lateIssues.reduce((s, i) => s + i.report_count, 0);

  const cats = await categoryStats();
  const growth = [...cats].sort((a, b) => b.last7 - b.prev7 - (a.last7 - a.prev7))[0];
  const dist = (await districtStats()).sort((a, b) => b.overdue - a.overdue)[0];

  const catName = (c: string) => {
    const entry = CATEGORIES[c as Category];
    return entry ? pickLang(entry.name, lang) : c;
  };
  const ru = lang === "ru";

  const rulesLines = [
    top
      ? ru
        ? `Срочных открытых проблем: ${urgentCount}. Самая массовая — «${top.title_ru}» (${districtName(top.district, lang)}), ${top.report_count} обращений.`
        : `Ochiq shoshilinch muammolar: ${urgentCount}. Eng koʻp shikoyat qilingani — «${top.title_uz}» (${districtName(top.district, lang)}), ${top.report_count} ta murojaat.`
      : ru
        ? `Срочных открытых проблем: ${urgentCount}.`
        : `Ochiq shoshilinch muammolar: ${urgentCount}.`,
    growth && growth.last7 > growth.prev7
      ? ru
        ? `Растёт категория «${catName(growth.category)}»: ${growth.last7} новых проблем за неделю против ${growth.prev7} неделей раньше.`
        : `«${catName(growth.category)}» toifasi oʻsmoqda: bu hafta ${growth.last7} ta yangi muammo, oʻtgan hafta ${growth.prev7} ta edi.`
      : ru
        ? "Ни одна категория за неделю заметно не выросла."
        : "Bu hafta hech bir toifa sezilarli oʻsmadi.",
    dist && dist.overdue > 0
      ? ru
        ? `Больше всего просрочек — ${districtName(dist.district, lang)}: ${dist.overdue}${dist.avg_rating ? `, оценка жителей ${dist.avg_rating.toFixed(1)}` : ""}.`
        : `Eng koʻp muddati oʻtganlar — ${districtName(dist.district, lang)}: ${dist.overdue} ta${dist.avg_rating ? `, aholi bahosi ${dist.avg_rating.toFixed(1)}` : ""}.`
      : ru
        ? "Просроченных проблем нет."
        : "Muddati oʻtgan muammolar yoʻq.",
    ru
      ? `На сегодня: закрыть ${lateIssues.length} просроченных проблем — это ответ сразу ${lateReports} жителям.`
      : `Bugun: muddati oʻtgan ${lateIssues.length} ta muammoni yopish — bu birdaniga ${lateReports} nafar fuqaroga javob.`,
  ];

  let lines = rulesLines;
  let source: "ai" | "rules" = "rules";
  let model = "rules/local";

  const overDailyLimit = await isOverDailyAiLimit();
  if (aiEnabled() && !overDailyLimit) {
    const facts = `Данные службы обращений граждан на сегодня:\n${rulesLines.join("\n")}\nКатегории (открыто/за 7 дней/за прошлые 7 дней): ${cats
      .map((c) => `${c.category} ${c.open}/${c.last7}/${c.prev7}`)
      .join(", ")}\n\nНапиши сводку на ${ru ? "русском" : "узбекском (латиница)"} языке.`;
    const d = await writeDigest(facts, { overDailyLimit });
    if (d.text && d.source === "ai") {
      const parsed = d.text
        .split("\n")
        .map((s) => s.replace(/^[•\-\*\s]+/, "").trim())
        .filter(Boolean);
      if (parsed.length > 0) {
        lines = parsed;
        source = "ai";
        model = d.model || "ai";
        await recordAiUsage();
      }
    }
  }

  const generatedAt = new Date().toISOString();
  await writeCachedDigest({ lang, lines, source, model, generated_at: generatedAt });

  return { lines, source, model, generatedAt };
}
