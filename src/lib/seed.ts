import type postgres from "postgres";
import { CATEGORIES, FERGANA_DISTRICTS as DISTRICTS, slaHours, type Category, type Priority, type Status } from "./domain";

// Demo dataset. Everything inserted here is flagged is_demo = true and the UI
// labels it as demo data. It exists so the dashboard and the map can be
// evaluated; it is not real statistics and must never be presented as such.

type Tpl = { uz: string; ru: string; texts: { lang: "uz" | "ru"; text: string }[]; priority?: Priority };

const T: Record<Category, Tpl[]> = {
  electricity: [
    {
      uz: "Uyda kuchlanish tushib ketmoqda",
      ru: "Падает напряжение в доме",
      texts: [
        { lang: "uz", text: "Kechqurun chiroqlar xiralashib qoladi, muzlatgich oʻchib qolyapti. Bir haftadan beri shunday." },
        { lang: "ru", text: "Вечером лампы еле горят, холодильник отключается. Уже неделю так, соседи тоже жалуются." },
        { lang: "uz", text: "Kuchlanish 170 voltgacha tushadi, konditsioner ishlamayapti." },
      ],
    },
    {
      uz: "Mahallada svet yoʻq",
      ru: "В махалле нет света",
      priority: "urgent",
      texts: [
        { lang: "uz", text: "Ertalabdan beri butun koʻchada svet yoʻq, hech kim telefonni olmayapti." },
        { lang: "ru", text: "С утра нет света на всей улице, на горячую линию не дозвониться." },
        { lang: "uz", text: "Svet 6 soatdan beri yoʻq, uyda keksa odam bor, kislorod apparati ishlamayapti." },
      ],
    },
    {
      uz: "Transformator shovqin qilyapti va uchqun chiqaryapti",
      ru: "Трансформатор гудит и искрит",
      priority: "urgent",
      texts: [
        { lang: "ru", text: "Трансформаторная будка возле детской площадки искрит, дети рядом играют." },
        { lang: "uz", text: "Transformatordan uchqun chiqyapti, bolalar maydonchasi yonida, xavfli." },
      ],
    },
  ],
  water: [
    {
      uz: "Suv bosimi juda past",
      ru: "Очень слабый напор воды",
      texts: [
        { lang: "uz", text: "4-qavatdan yuqoriga suv chiqmayapti, faqat kechasi ozgina keladi." },
        { lang: "ru", text: "На верхних этажах воды нет днём, только ночью тонкой струйкой." },
        { lang: "uz", text: "Suv bosimi past, kir yuvish mashinasi ishlamaydi." },
      ],
    },
    {
      uz: "Suv quvuri yorilgan, koʻchani suv bosgan",
      ru: "Прорыв трубы, улицу заливает",
      priority: "urgent",
      texts: [
        { lang: "ru", text: "Прорвало трубу на перекрёстке, вода течёт уже второй день, асфальт проваливается." },
        { lang: "uz", text: "Quvur yorilib, suv koʻchaga oqyapti, ikki kundan beri hech kim kelmadi." },
        { lang: "uz", text: "Chorrahada suv oqib yotibdi, mashinalar oʻta olmayapti." },
      ],
    },
    {
      uz: "Jo'mrakdan loyqa suv kelyapti",
      ru: "Из крана идёт мутная вода",
      texts: [
        { lang: "ru", text: "Из крана течёт жёлтая мутная вода с запахом, пить невозможно." },
        { lang: "uz", text: "Suv sariq rangda, hidi bor. Bolalarga ichirishga qoʻrqamiz." },
      ],
    },
  ],
  heating: [
    {
      uz: "Batareyalar sovuq",
      ru: "Холодные батареи",
      texts: [
        { lang: "uz", text: "Isitish mavsumi boshlangan, lekin batareyalar sovuq. Uyda 14 daraja." },
        { lang: "ru", text: "Отопление включили, но батареи еле тёплые, дома +15, ребёнок болеет." },
        { lang: "ru", text: "В нашем подъезде батареи холодные, в соседнем тёплые." },
      ],
    },
    {
      uz: "Issiq suv kelmayapti",
      ru: "Нет горячей воды",
      texts: [
        { lang: "uz", text: "Uch haftadan beri issiq suv yoʻq, toʻlovni esa olishyapti." },
        { lang: "ru", text: "Горячей воды нет почти месяц, а в квитанции начисляют." },
      ],
    },
  ],
  gas: [
    {
      uz: "Gaz bosimi past, plita yonmayapti",
      ru: "Слабое давление газа",
      texts: [
        { lang: "uz", text: "Kechqurun gaz juda past, ovqat pishirib boʻlmaydi." },
        { lang: "ru", text: "Вечером газ еле горит, котёл отключается." },
      ],
    },
    {
      uz: "Gaz hidi kelyapti",
      ru: "Запах газа во дворе",
      priority: "urgent",
      texts: [
        { lang: "ru", text: "Во дворе возле газовой трубы сильный запах газа со вчерашнего вечера." },
        { lang: "uz", text: "Hovlida gaz hidi kelyapti, quvur eski va zanglagan." },
      ],
    },
  ],
  roads: [
    {
      uz: "Yoʻlda katta chuqur",
      ru: "Большая яма на дороге",
      texts: [
        { lang: "uz", text: "Avtobus bekati oldida katta chuqur, kecha mashina gʻildiragi yorildi." },
        { lang: "ru", text: "Огромная яма у остановки, после дождя её не видно, уже несколько аварий." },
        { lang: "uz", text: "Chuqur bir oydan beri turibdi, kechasi juda xavfli." },
        { lang: "ru", text: "Яма на дороге растёт, водители объезжают по встречке." },
      ],
    },
    {
      uz: "Trotuar buzilgan, aravacha bilan oʻtib boʻlmaydi",
      ru: "Разбит тротуар, не проехать с коляской",
      texts: [
        { lang: "ru", text: "Тротуар у школы весь разбит, с коляской и на инвалидной коляске не пройти." },
        { lang: "uz", text: "Maktab yonidagi trotuar butunlay buzilgan, bolalar yoʻlning oʻzidan yurishyapti." },
      ],
    },
    {
      uz: "Svetofor ishlamayapti",
      ru: "Не работает светофор",
      priority: "high",
      texts: [
        { lang: "uz", text: "Chorrahadagi svetofor 3 kundan beri ishlamayapti, piyodalar uchun xavfli." },
        { lang: "ru", text: "Светофор на перекрёстке мигает жёлтым уже третий день." },
      ],
    },
  ],
  waste: [
    {
      uz: "Chiqindi olib ketilmayapti",
      ru: "Не вывозят мусор",
      texts: [
        { lang: "uz", text: "Konteynerlar toʻlib ketgan, bir haftadan beri mashina kelmadi, hid butun hovliga tarqalgan." },
        { lang: "ru", text: "Мусорные баки переполнены, мусор лежит на земле, собаки растаскивают." },
        { lang: "ru", text: "Мусор не вывозят уже 8 дней, платим исправно." },
        { lang: "uz", text: "Chiqindi uyumi yonib ketdi, tutun uylarga kiryapti." },
      ],
    },
    {
      uz: "Noqonuniy axlatxona",
      ru: "Стихийная свалка",
      texts: [
        { lang: "ru", text: "За домом образовалась стихийная свалка строительного мусора." },
        { lang: "uz", text: "Ariq boʻyiga qurilish chiqindilarini tashlashyapti." },
      ],
    },
  ],
  lighting: [
    {
      uz: "Koʻchada chiroqlar yonmayapti",
      ru: "Не горят фонари на улице",
      texts: [
        { lang: "uz", text: "Koʻchamizda bir oydan beri chiroq yoʻq, kechqurun ayollar yurishga qoʻrqadi." },
        { lang: "ru", text: "На улице не горит ни один фонарь, вечером полная темнота." },
        { lang: "ru", text: "Фонари возле школы не работают, дети возвращаются в темноте." },
      ],
    },
  ],
  housing: [
    {
      uz: "Lift ishlamayapti",
      ru: "Не работает лифт",
      priority: "high",
      texts: [
        { lang: "ru", text: "Лифт в 9-этажке не работает две недели, на 8 этаже живёт бабушка, не может выйти." },
        { lang: "uz", text: "Lift buzilgan, nogironlar aravachasidagi qoʻshnimiz uydan chiqa olmayapti." },
      ],
    },
    {
      uz: "Tom oqyapti",
      ru: "Протекает крыша",
      texts: [
        { lang: "uz", text: "Yomgʻir yogʻsa, oxirgi qavatdagi kvartiralarni suv bosadi." },
        { lang: "ru", text: "Крыша течёт, на потолке плесень, ТСЖ обещает уже полгода." },
      ],
    },
    {
      uz: "Podyezd eshigi buzilgan",
      ru: "Сломана дверь подъезда",
      texts: [{ lang: "ru", text: "Дверь подъезда не закрывается, в подъезде ночуют посторонние." }],
    },
  ],
  other: [
    {
      uz: "Daydi itlar koʻpayib ketgan",
      ru: "Много бездомных собак",
      texts: [
        { lang: "uz", text: "Maktab yonida daydi itlar toʻdasi, bolalarni qoʻrqitishyapti." },
        { lang: "ru", text: "Стая собак у школы, вчера покусали ребёнка." },
      ],
    },
    {
      uz: "Bolalar maydonchasi buzilgan",
      ru: "Сломана детская площадка",
      texts: [{ lang: "uz", text: "Arg'imchoq siniq, temirlari chiqib turibdi, bolalar jarohat olishi mumkin." }],
    },
  ],
};

const STREETS = [
  "Alisher Navoiy", "Mustaqillik", "Al-Fargʻoniy", "Marg'ilon", "Qoʻqon", "Mashrab", "Furqat",
  "Bogʻishamol", "Muqimiy", "Bunyodkor", "Yangi hayot", "Ipak yoʻli", "Turkiston", "Navroʻz",
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const RATING_COMMENTS = [
  "Tez hal qilishdi, rahmat!",
  "Сделали за два дня, спасибо.",
  "Hal qilishdi, lekin juda kech.",
  "Починили, но через неделю снова сломалось.",
  "Normal.",
];

export async function seedDemo(tx: postgres.TransactionSql) {
  const r = rng(20261127);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const H = 3600_000;

  // Category weights loosely mirror what people complain about most.
  const weighted: Category[] = [
    ...Array(9).fill("waste"), ...Array(9).fill("roads"), ...Array(7).fill("water"),
    ...Array(6).fill("electricity"), ...Array(6).fill("heating"), ...Array(5).fill("lighting"),
    ...Array(5).fill("housing"), ...Array(3).fill("gas"), ...Array(3).fill("other"),
  ];
  // Some districts get noticeably worse service so the analytics has a story.
  const slowDistricts = new Set(["buvayda", "furqat", "yozyovon", "quvasoy-sh"]);
  // Most reports come from the cities, where most people live and where the MVP is piloted.
  const districtPool = [
    ...Array(16).fill("fargona-sh"), ...Array(7).fill("qoqon-sh"), ...Array(6).fill("margilon-sh"),
    ...Array(3).fill("quvasoy-sh"), ...DISTRICTS.filter((d) => !d.city).flatMap((d) => [d.id, d.id]),
  ] as string[];

  const reportRows: Record<string, unknown>[] = [];
  const eventRows: Record<string, unknown>[] = [];
  let codeN = 0;
  const code = () => `MJ-D${String(++codeN).padStart(4, "0")}`;

  for (let i = 0; i < 80; i++) {
    const category = pick(weighted);
    const tpl = pick(T[category]);
    const did = pick(districtPool);
    const district = DISTRICTS.find((d) => d.id === did)!;
    const spread = district.city ? 0.035 : 0.05;
    const lat = district.lat + (r() - 0.5) * spread;
    const lng = district.lng + (r() - 0.5) * spread * 1.3;
    let ageH = Math.floor(r() * 24 * 40) + 2;
    let createdAt = now - ageH * H;
    const reportsN = Math.max(1, Math.floor(r() ** 2.2 * 14)) + (tpl.priority === "urgent" ? 2 : 0);
    let priority: Priority = tpl.priority ?? "normal";
    if (priority === "normal" && reportsN >= 6) priority = "high";
    let due = createdAt + slaHours(category, priority) * H;
    const slow = slowDistricts.has(district.id);

    // Older issues are more likely to be closed; slow districts close less.
    const closeChance = Math.min(0.92, ageH / (24 * 12)) * (slow ? 0.5 : 1);
    let status: Status;
    const roll = r();
    if (roll < closeChance) status = r() < 0.06 ? "rejected" : "resolved";
    else status = pick(["new", "assigned", "in_progress", "in_progress"] as Status[]);
    if (ageH < 6) status = "new";
    // Open issues are recent: a few slip past their deadline, most are within it.
    if (status !== "resolved" && status !== "rejected") {
      ageH = Math.max(2, Math.round(slaHours(category, priority) * (0.1 + r() * (slow ? 2.4 : 1.4))));
      createdAt = now - ageH * H;
      due = createdAt + slaHours(category, priority) * H;
      if (ageH < 6) status = "new";
    }

    const span = Math.max(2, Math.min(ageH - 1, slaHours(category, priority) * (slow ? 2.2 : 0.8) * (0.4 + r())));
    const resolvedAt = status === "resolved" || status === "rejected" ? createdAt + span * H : null;
    const updatedAt = resolvedAt ?? createdAt + Math.min(ageH - 1, 4 + r() * 30) * H;
    const street = pick(STREETS);

    const [{ id }] = await tx`
      insert into issues (category, district, lat, lng, title_uz, title_ru, summary, priority, status,
        report_count, created_at, updated_at, due_at, resolved_at, is_demo)
      values (${category}, ${district.id}, ${lat}, ${lng}, ${tpl.uz}, ${tpl.ru},
        ${`${tpl.ru}. ${district.name.ru}, ул. ${street}. Сообщений: ${reportsN}.`}, ${priority}, ${status},
        ${reportsN}, ${new Date(createdAt)}, ${new Date(updatedAt)}, ${new Date(due)},
        ${resolvedAt ? new Date(resolvedAt) : null}, true)
      returning id`;

    for (let k = 0; k < reportsN; k++) {
      const t = tpl.texts[k % tpl.texts.length];
      const at = createdAt + (k === 0 ? 0 : r() * Math.max(1, (resolvedAt ?? now) - createdAt));
      const rated = status === "resolved" && k === 0 && r() < 0.75;
      const rating = rated ? (slow ? pick([2, 3, 3, 4]) : pick([4, 5, 5, 3])) : null;
      reportRows.push({
        code: code(), issue_id: id, text: t.text, lang: t.lang,
        lat: lat + (r() - 0.5) * 0.002, lng: lng + (r() - 0.5) * 0.002,
        address: `${district.name.uz}, ${street} koʻchasi`, ai_source: "demo", ai_confidence: 0.75 + r() * 0.24,
        rating, rating_comment: rating ? pick(RATING_COMMENTS) : null, created_at: new Date(at), is_demo: true,
      });
    }

    const agency = CATEGORIES[category].agency.ru;
    eventRows.push({ issue_id: id, status: "new", note: "Обращение принято, ИИ определил категорию и исполнителя", actor: "ai", created_at: new Date(createdAt) });
    const steps: Status[] = status === "new" ? [] :
      status === "assigned" ? ["assigned"] :
      status === "in_progress" ? ["assigned", "in_progress"] :
      ["assigned", "in_progress", status];
    for (let s = 0; s < steps.length; s++) {
      const st = steps[s];
      const end = resolvedAt ?? updatedAt;
      const at = createdAt + ((end - createdAt) * (s + 1)) / (steps.length + 0.3);
      const note =
        st === "assigned" ? `Передано: ${agency}` :
        st === "in_progress" ? "Бригада выехала на место" :
        st === "resolved" ? "Работы выполнены, фотоотчёт приложен" :
        "Не относится к компетенции, перенаправлено заявителю";
      eventRows.push({ issue_id: id, status: st, note, actor: "operator", created_at: new Date(at) });
    }
  }
  // Bulk inserts keep the first-run seed fast even when the database is far away.
  for (let i = 0; i < reportRows.length; i += 200) await tx`insert into reports ${tx(reportRows.slice(i, i + 200) as never)}`;
  for (let i = 0; i < eventRows.length; i += 200) await tx`insert into events ${tx(eventRows.slice(i, i + 200) as never)}`;

}
