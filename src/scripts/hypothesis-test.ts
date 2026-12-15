// Hypothesis check for the hackathon "Burilish / Поворот" slide:
// "The AI routes a complaint to the right service without manual sorting."
//
// Input: hypothesis/complaints.csv with columns  n;source;text;expected
//   expected = the service a person picked BEFORE running the test, as a category id:
//   electricity, water, heating, gas, roads, waste, lighting, housing, other
// Run:   npm run hypothesis
// Nothing is written to the site's database: complaints only go through the AI classifier.
// Output: a table in the console, hypothesis/results.csv and hypothesis/results.md.

import fs from "node:fs";
import path from "node:path";
import { analyzeReport, aiEnabled } from "../lib/ai";
import { CATEGORIES, CATEGORY_IDS, type Category } from "../lib/domain";

const DIR = path.join(process.cwd(), "hypothesis");
const INPUT = path.join(DIR, "complaints.csv");
const PASS_THRESHOLD = 16;

type Row = { n: string; source: string; text: string; expected: Category };

function parseCsv(raw: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quoted) {
      if (ch === '"' && raw[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ";") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && raw[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  return rows;
}

function readRows(): Row[] {
  if (!fs.existsSync(INPUT)) {
    console.error(`Нет файла ${INPUT}. Заполните его по шаблону hypothesis/complaints.csv.`);
    process.exit(1);
  }
  const lines = parseCsv(fs.readFileSync(INPUT, "utf8").replace(/^﻿/, ""));
  const [, ...body] = lines; // first line is the header
  const rows: Row[] = [];
  for (const cols of body) {
    const [n, source, text, expectedRaw] = cols.map((c) => (c ?? "").trim());
    if (!text) continue;
    const expected = expectedRaw.toLowerCase() as Category;
    if (!CATEGORY_IDS.includes(expected)) {
      console.error(`Строка ${n}: служба «${expectedRaw}» не из списка: ${CATEGORY_IDS.join(", ")}`);
      process.exit(1);
    }
    rows.push({ n, source, text, expected });
  }
  return rows;
}

const csvCell = (s: string) => `"${s.replace(/"/g, '""')}"`;

async function main() {
  if (!aiEnabled()) {
    console.error("ИИ не настроен: добавьте ANTHROPIC_API_KEY (или другой ключ) в .env.local. Без ключа проверялись бы правила, а не ИИ.");
    process.exit(1);
  }
  const rows = readRows();
  console.log(`Жалоб: ${rows.length}. Отправляю в ИИ по одной...\n`);

  const results: { row: Row; got: Category; model: string; source: string; confidence: number; ok: boolean }[] = [];
  for (const row of rows) {
    const a = await analyzeReport({ text: row.text });
    const ok = a.category === row.expected;
    results.push({ row, got: a.category, model: a.model, source: a.source, confidence: a.confidence, ok });
    console.log(
      `${ok ? "✓" : "✗"} #${row.n}  ожидали: ${CATEGORIES[row.expected].agency.ru}  |  ИИ: ${CATEGORIES[a.category].agency.ru}  (${a.model}, ${Math.round(a.confidence * 100)}%)`,
    );
  }

  const correct = results.filter((r) => r.ok).length;
  const viaRules = results.filter((r) => r.source === "rules").length;
  // A result decided by the keyword rules is not a test of the AI: such a run is not valid.
  const verdict =
    viaRules > 0 ? "НЕ ПРОВЕРЕНА (часть жалоб разобрал не ИИ, запустите снова)" : correct >= PASS_THRESHOLD ? "ПОДТВЕРЖДЕНА" : "ОПРОВЕРГНУТА";
  console.log(`\nВерно: ${correct} из ${results.length}. Порог: ${PASS_THRESHOLD}. Гипотеза ${verdict}.`);
  if (viaRules > 0) console.log(`Внимание: ${viaRules} жалоб разобраны правилами, а не ИИ (ИИ был недоступен).`);

  fs.writeFileSync(
    path.join(DIR, "results.csv"),
    "﻿" +
      ["n;source;text;expected;ai;correct;model;confidence"]
        .concat(
          results.map((r) =>
            [r.row.n, csvCell(r.row.source), csvCell(r.row.text), r.row.expected, r.got, r.ok ? "да" : "нет", r.model, r.confidence.toFixed(2)].join(";"),
          ),
        )
        .join("\n"),
  );

  const md = [
    `# Проверка гипотезы: ИИ направляет жалобу в нужную службу`,
    ``,
    `Дата: ${new Date().toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" })}`,
    `Жалоб: ${results.length}. Верно направлено: **${correct}**. Порог: ${PASS_THRESHOLD}. Итог: **гипотеза ${verdict.toLowerCase()}**.`,
    ``,
    `| # | Источник | Ожидали | ИИ направил | Верно |`,
    `|---|---|---|---|---|`,
    ...results.map(
      (r) =>
        `| ${r.row.n} | ${r.row.source} | ${CATEGORIES[r.row.expected].agency.ru} | ${CATEGORIES[r.got].agency.ru} | ${r.ok ? "✓" : "✗"} |`,
    ),
    ``,
    `Ошибки:`,
    ...results.filter((r) => !r.ok).map((r) => `- #${r.row.n}: «${r.row.text.slice(0, 120)}» — ожидали ${CATEGORIES[r.row.expected].name.ru}, ИИ: ${CATEGORIES[r.got].name.ru}`),
  ].join("\n");
  fs.writeFileSync(path.join(DIR, "results.md"), md);
  console.log(`\nСохранено: hypothesis/results.csv и hypothesis/results.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
