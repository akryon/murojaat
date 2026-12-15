import { CATEGORIES, DISTRICTS, PRIORITIES, type Category, type Lang, type Priority } from "./domain";
import { toNewUzbekLatin } from "./uz-script";

// Event notes are stored in Russian (the working language of the agencies).
// Citizens reading in Uzbek (classic or 2026 new Latin) get the system-generated ones translated here;
// free-text operator comments are shown as written.
export function noteText(note: string | null, lang: Lang): string | null {
  if (!note || lang === "ru") return note;
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/^Обращение принято, ИИ определил категорию и исполнителя/, () => "Murojaat qabul qilindi, SI toifa va masʼul idorani aniqladi"],
    [/^ИИ определил категорию и исполнителя(?:\.\s*(.+))?/, (m) =>
      m[1] ? "SI toifa va masʼul idorani aniqladi." : "SI toifa va masʼul idorani aniqladi",
    ],
    [/^Передано: (.+?)(?: — ([\s\S]*))?$/, (m) => {
      const c = Object.values(CATEGORIES).find((x) => x.agency.ru === m[1]);
      return `Masʼulga yuborildi: ${c ? c.agency.uz : m[1]}${m[2] ? ` — ${m[2]}` : ""}`;
    }],
    [/^Служба вернула проблему в хокимият(?:: ([\s\S]*))?/, (m) => `Idora muammoni hokimlikka qaytardi${m[1] ? `: ${m[1]}` : ""}`],
    [/^Бригада выехала на место/, () => "Brigada joyga chiqdi"],
    [/^Работы выполнены/, () => "Ishlar bajarildi, foto-hisobot ilova qilindi"],
    [/^Не относится к компетенции/, () => "Idora vakolatiga kirmaydi, arizachiga yoʻnaltirildi"],
    [/^Приоритет повышен до «(.+?)»: (\d+)/, (m) => `Ustuvorlik «${m[1] === "срочно" ? "shoshilinch" : "yuqori"}» darajaga oshirildi: bitta muammo boʻyicha ${m[2]} ta murojaat`],
    [/^Новое обращение объединено с этой проблемой \(всего (\d+)\)/, (m) => `Yangi murojaat shu muammoga qoʻshildi (jami ${m[1]})`],
    [/^Заявитель оценил решение: (\d)\/5(?: — «(.*)»)?/, (m) => `Arizachi baho berdi: ${m[1]}/5${m[2] ? ` — «${m[2]}»` : ""}`],
    [/^Срок сорван — проблема автоматически передана в хокимият/, () => "Muddat oʻtdi — muammo avtomatik ravishda viloyat hokimligiga yuborildi"],
    [/^Эскалация отправлена в Telegram хокимията/, () => "Eskalatsiya hokimlik Telegram kanaliga yuborildi"],
    [/^Эскалация зафиксирована в журнале хокимията/, () => "Eskalatsiya hokimlik jurnalida qayd etildi"],
    [/^Ещё один житель подтвердил проблему \(всего (\d+)\)/, (m) => `Yana bir fuqaro muammoni tasdiqladi (jami ${m[1]})`],
    [/^Приоритет повышен до «высокий»: проблему подтвердили (\d+)/, (m) => `Ustuvorlik «yuqori» darajaga oshirildi: muammoni ${m[1]} nafar fuqaro tasdiqladi`],
    [/^Заявитель не подтвердил решение/, () => "Arizachi natijani tasdiqlamadi — muammo qayta ochildi"],
    [/^Диспетчер проверил и уточнил карточку(?:\s*\((.+)\))?(?::\s*(.+))?$/, (m) => {
      const details = m[1] ? translateReassignDetails(m[1]) : "";
      const extra = m[2] ? `: ${m[2]}` : "";
      return `Dispetcher kartochkani tekshirdi va aniqlashtirdi${details ? ` (${details})` : ""}${extra}`;
    }],
    [/^Диспетчер подтвердил классификацию ИИ(?::\s*(.+))?$/, (m) =>
      `Dispetcher SI tasnifini tasdiqladi${m[1] ? `: ${m[1]}` : ""}`,
    ],
    [/^ИИ-проверка фото «до\/после»: подтверждено(?: — ([\s\S]*))?$/, (m) =>
      `SI foto-tekshiruvi («oldin/keyin»): tasdiqlandi${m[1] ? ` — ${m[1]}` : ""}`,
    ],
    [/^ИИ-проверка фото «до\/после»: требуется проверка(?: — ([\s\S]*))?$/, (m) =>
      `SI foto-tekshiruvi («oldin/keyin»): qoʻshimcha tekshiruv talab etiladi${m[1] ? ` — ${m[1]}` : ""}`,
    ],
    [/^Автопроверка фото пропущена(?:\s*\(([\s\S]*)\))?$/, () =>
      "Avtomatik foto-tekshiruv oʻtkazib yuborildi",
    ],
  ];
  for (const [re, f] of rules) {
    const m = note.match(re);
    if (m) {
      const translated = f(m);
      return lang === "uz_new" ? toNewUzbekLatin(translated) : translated;
    }
  }
  return note;
}

function translateReassignDetails(raw: string): string {
  return raw
    .split(", ")
    .map((part) => {
      const [k, v] = part.split(": ");
      if (!v) return part;
      if (k === "категория") {
        const cat = CATEGORIES[v as Category];
        return `toifa: ${cat ? cat.name.uz : v}`;
      }
      if (k === "приоритет") {
        const pr = PRIORITIES[v as Priority];
        return `ustuvorlik: ${pr ? pr.uz : v}`;
      }
      if (k === "район") {
        const d = DISTRICTS.find((x) => x.id === v);
        return `hudud: ${d ? d.name.uz : v}`;
      }
      return part;
    })
    .join(", ");
}
