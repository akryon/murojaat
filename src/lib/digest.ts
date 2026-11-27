import { sql, ready } from "./db";
import { categoryStats, districtStats } from "./queries";
import { writeDigest, aiEnabled } from "./ai";
import { CATEGORIES, districtName, OPEN_STATUSES, type Category, type Lang } from "./domain";

let cache: { at: number; lang: Lang; lines: string[]; source: "claude" | "rules" } | null = null;

export async function dailyDigest(lang: Lang): Promise<{ lines: string[]; source: "claude" | "rules" }> {
  if (cache && cache.lang === lang && Date.now() - cache.at < 10 * 60_000) return cache;
  await ready();
  const [urgent] = await sql<{ n: number }[]>`select count(*)::int as n from issues where priority='urgent' and status in ${sql(OPEN_STATUSES)}`;
  const [top] = await sql<{ title_ru: string; title_uz: string; district: string; report_count: number }[]>`
    select title_ru, title_uz, district, report_count from issues where status in ${sql(OPEN_STATUSES)} order by report_count desc limit 1`;
  const cats = await categoryStats();
  const growth = [...cats].sort((a, b) => b.last7 - b.prev7 - (a.last7 - a.prev7))[0];
  const dist = (await districtStats()).sort((a, b) => b.overdue - a.overdue)[0];
  const [late] = await sql<{ n: number; reports: number }[]>`
    select count(*)::int as n, coalesce(sum(report_count),0)::int as reports from issues where status in ${sql(OPEN_STATUSES)} and due_at < now()`;
  const catName = (c: string) => CATEGORIES[c as Category]?.name[lang] ?? c;
  const ru = lang === "ru";

  const lines = [
    ru
      ? `Срочных открытых проблем: ${urgent.n}. Самая массовая — «${top?.title_ru}» (${districtName(top?.district ?? "", lang)}), ${top?.report_count} обращений.`
      : `Ochiq shoshilinch muammolar: ${urgent.n}. Eng koʻp shikoyat qilingani — «${top?.title_uz}» (${districtName(top?.district ?? "", lang)}), ${top?.report_count} ta murojaat.`,
    growth && growth.last7 > growth.prev7
      ? ru
        ? `Растёт категория «${catName(growth.category)}»: ${growth.last7} новых проблем за неделю против ${growth.prev7} неделей раньше.`
        : `«${catName(growth.category)}» toifasi oʻsmoqda: bu hafta ${growth.last7} ta yangi muammo, oʻtgan hafta ${growth.prev7} ta edi.`
      : ru
        ? "Ни одна категория за неделю заметно не выросла."
        : "Bu hafta hech bir toifa sezilarli oʻsmadi.",
    dist && dist.overdue > 0
      ? ru
        ? `Больше всего просрочек в районе ${districtName(dist.district, lang)}: ${dist.overdue}${dist.avg_rating ? `, оценка жителей ${dist.avg_rating.toFixed(1)}` : ""}.`
        : `Eng koʻp muddati oʻtganlar ${districtName(dist.district, lang)} tumanida: ${dist.overdue} ta${dist.avg_rating ? `, aholi bahosi ${dist.avg_rating.toFixed(1)}` : ""}.`
      : ru ? "Просроченных проблем нет." : "Muddati oʻtgan muammolar yoʻq.",
    ru
      ? `На сегодня: закрыть ${late.n} просроченных проблем — это ответ сразу ${late.reports} жителям.`
      : `Bugun: muddati oʻtgan ${late.n} ta muammoni yopish — bu birdaniga ${late.reports} nafar fuqaroga javob.`,
  ];

  let result: { lines: string[]; source: "claude" | "rules" } = { lines, source: "rules" };
  if (aiEnabled()) {
    const facts = `Данные службы обращений г. Ташкента на сегодня:\n${lines.join("\n")}\nКатегории (открыто/за 7 дней/за прошлые 7 дней): ${cats
      .map((c) => `${c.category} ${c.open}/${c.last7}/${c.prev7}`)
      .join(", ")}\n\nНапиши сводку на ${ru ? "русском" : "узбекском (латиница)"} языке.`;
    const d = await writeDigest(facts);
    if (d.text) result = { lines: d.text.split("\n").map((s) => s.replace(/^[•\-\s]+/, "").trim()).filter(Boolean), source: "claude" };
  }
  cache = { at: Date.now(), lang, ...result };
  return result;
}
