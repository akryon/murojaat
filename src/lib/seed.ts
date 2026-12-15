import type postgres from "postgres";
import {
  CATEGORIES,
  FERGANA_DISTRICTS,
  slaHours,
  type Category,
  type Channel,
  type Lang,
  type Priority,
  type Status,
} from "./domain";

// Demo dataset. Everything inserted here is flagged is_demo = true and the UI
// labels it as demo data. Strictly uses FERGANA_DISTRICTS (the pilot region).

export type SeedIssue = {
  id: number;
  category: Category;
  district: string;
  lat: number;
  lng: number;
  title_uz: string;
  title_ru: string;
  summary: string;
  priority: Priority;
  status: Status;
  report_count: number;
  created_at: string;
  updated_at: string;
  due_at: string;
  resolved_at: string | null;
  is_demo: boolean;
  supporters: number;
  after_photo: string | null;
  after_media_id: string | null;
  escalated_at: string | null;
  needs_review: boolean;
  ai_model: string | null;
  channel: Channel;
  secondary_category?: Category | null;
  verification_status?: "verified" | "suspicious" | "unverified" | null;
  verification_note?: string | null;
};

export type SeedReport = {
  id: number;
  code: string;
  issue_id: number;
  text: string;
  lang: Lang;
  photo: string | null;
  media_id: string | null;
  lat: number;
  lng: number;
  address: string | null;
  contact: string | null;
  ai_source: string;
  ai_model: string | null;
  ai_confidence: number | null;
  channel: Channel;
  rating: number | null;
  rating_comment: string | null;
  created_at: string;
  is_demo: boolean;
  verified_oneid?: boolean;
  oneid_hash?: string | null;
};

export type SeedEvent = {
  id: number;
  issue_id: number;
  status: Status | null;
  note: string | null;
  actor: string;
  created_at: string;
};

export type SeedOutbox = {
  id: number;
  issue_id: number;
  channel: string;
  status: string;
  payload: Record<string, unknown>;
  error: string | null;
  created_at: string;
  sent_at: string | null;
};

export type DemoDataset = {
  issues: SeedIssue[];
  reports: SeedReport[];
  events: SeedEvent[];
  outbox: SeedOutbox[];
};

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
      uz: "Joʻmrakdan loyqa suv kelyapti",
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
      texts: [{ lang: "uz", text: "Argʻimchoq siniq, temirlari chiqib turibdi, bolalar jarohat olishi mumkin." }],
    },
  ],
};

const STREETS = [
  "Alisher Navoiy",
  "Mustaqillik",
  "Al-Fargʻoniy",
  "Margʻilon",
  "Qoʻqon",
  "Mashrab",
  "Furqat",
  "Bogʻishamol",
  "Muqimiy",
  "Bunyodkor",
  "Yangi hayot",
  "Ipak yoʻli",
  "Turkiston",
  "Navroʻz",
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

export function buildDemoDataset(nowMs: number = Date.now()): DemoDataset {
  const r = rng(20261127);
  const pick = <TItem,>(a: readonly TItem[]) => a[Math.floor(r() * a.length)];
  const H = 3_600_000;

  const weighted: Category[] = [
    ...Array(9).fill("waste"),
    ...Array(9).fill("roads"),
    ...Array(7).fill("water"),
    ...Array(6).fill("electricity"),
    ...Array(6).fill("heating"),
    ...Array(5).fill("lighting"),
    ...Array(5).fill("housing"),
    ...Array(3).fill("gas"),
    ...Array(3).fill("other"),
  ];
  const slowDistricts = new Set(["buvayda", "furqat", "yozyovon", "quvasoy-sh"]);
  const districtPool = [
    ...Array(16).fill("fargona-sh"),
    ...Array(7).fill("qoqon-sh"),
    ...Array(6).fill("margilon-sh"),
    ...Array(3).fill("quvasoy-sh"),
    ...FERGANA_DISTRICTS.filter((d) => !d.city).flatMap((d) => [d.id, d.id]),
  ] as string[];

  const issues: SeedIssue[] = [];
  const reports: SeedReport[] = [];
  const events: SeedEvent[] = [];
  const outbox: SeedOutbox[] = [];

  let reportId = 0;
  let eventId = 0;
  let outboxId = 0;
  let codeN = 0;
  const nextCode = () => `MJ-D${String(++codeN).padStart(4, "0")}`;

  // Target realistic distribution across 80 issues:
  // ~58% resolved/closed (46 resolved + 2 rejected = 48)
  // ~30% open on-time (23)
  // ~12% overdue & escalated (9)
  // Distribute buckets with deterministic shuffle so indices aren't grouped.
  const buckets: ("resolved" | "rejected" | "open_ontime" | "open_overdue")[] = [
    ...Array(46).fill("resolved"),
    ...Array(2).fill("rejected"),
    ...Array(23).fill("open_ontime"),
    ...Array(9).fill("open_overdue"),
  ];
  for (let i = buckets.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [buckets[i], buckets[j]] = [buckets[j], buckets[i]];
  }

  for (let i = 0; i < 80; i++) {
    const issueId = i + 1;
    const category = pick(weighted);
    const tpl = pick(T[category]);
    const did = pick(districtPool);
    const district = FERGANA_DISTRICTS.find((d) => d.id === did)!;
    const spread = district.city ? 0.035 : 0.05;
    const lat = Number((district.lat + (r() - 0.5) * spread).toFixed(5));
    const lng = Number((district.lng + (r() - 0.5) * spread * 1.3).toFixed(5));
    const reportsN = Math.max(1, Math.floor(r() ** 2.2 * 12)) + (tpl.priority === "urgent" ? 2 : 0);
    let priority: Priority = tpl.priority ?? "normal";
    if (priority === "normal" && reportsN >= 6) priority = "high";
    const slaH = slaHours(category, priority);
    const slow = slowDistricts.has(district.id);

    const bucket = buckets[i];
    let status: Status;
    let createdAt: number;
    let dueAt: number;
    let resolvedAt: number | null = null;
    let updatedAt: number;
    let escalatedAt: number | null = null;

    if (bucket === "resolved" || bucket === "rejected") {
      status = bucket;
      const ageH = Math.floor(r() * 24 * 26) + Math.max(6, Math.round(slaH * 0.6));
      createdAt = nowMs - ageH * H;
      dueAt = createdAt + slaH * H;
      const factor = slow ? 0.9 + r() * 1.1 : 0.25 + r() * 0.72;
      const spanH = Math.max(2, Math.min(ageH - 1, slaH * factor));
      resolvedAt = createdAt + spanH * H;
      updatedAt = resolvedAt;
    } else if (bucket === "open_ontime") {
      // Strictly within SLA (due_at > nowMs)
      const ageH = Math.max(1, Math.min(slaH - 2, slaH * (0.12 + r() * 0.65)));
      createdAt = nowMs - ageH * H;
      dueAt = createdAt + slaH * H;
      status = ageH < 5 ? "new" : pick(["new", "assigned", "in_progress", "in_progress"] as Status[]);
      updatedAt = createdAt + Math.min(ageH * 0.7, 2 + r() * 12) * H;
    } else {
      // Overdue & escalated (due_at < nowMs)
      const overdueMult = slow ? 1.25 + r() * 1.2 : 1.15 + r() * 0.85;
      const ageH = Math.max(slaH + 3, Math.round(slaH * overdueMult));
      createdAt = nowMs - ageH * H;
      dueAt = createdAt + slaH * H;
      status = pick(["assigned", "in_progress", "in_progress"] as Status[]);
      escalatedAt = dueAt;
      updatedAt = Math.min(nowMs - 30 * 60_000, dueAt + Math.min(6, (nowMs - dueAt) / H) * H);
    }

    const street = pick(STREETS);
    const channelRoll = r();
    const channel: Channel = channelRoll < 0.74 ? "web" : channelRoll < 0.92 ? "telegram" : "voice";
    const needsReview =
      (bucket === "open_ontime" || bucket === "open_overdue") &&
      (category === "other" || r() < 0.16);
    const supporters = r() < 0.45 ? Math.floor(r() * 5) : 0;

    issues.push({
      id: issueId,
      category,
      district: district.id,
      lat,
      lng,
      title_uz: tpl.uz,
      title_ru: tpl.ru,
      summary: `${tpl.ru}. ${district.name.ru}, ул. ${street}. Сообщений: ${reportsN}.`,
      priority,
      status,
      report_count: reportsN,
      created_at: new Date(createdAt).toISOString(),
      updated_at: new Date(updatedAt).toISOString(),
      due_at: new Date(dueAt).toISOString(),
      resolved_at: resolvedAt ? new Date(resolvedAt).toISOString() : null,
      is_demo: true,
      supporters,
      after_photo: null,
      after_media_id: null,
      escalated_at: escalatedAt ? new Date(escalatedAt).toISOString() : null,
      needs_review: needsReview,
      ai_model: needsReview ? "rules/local" : "demo/classifier",
      channel,
    });

    for (let k = 0; k < reportsN; k++) {
      const t = tpl.texts[k % tpl.texts.length];
      const at = createdAt + (k === 0 ? 0 : r() * Math.max(60_000, (resolvedAt ?? nowMs) - createdAt));
      const rated = status === "resolved" && k === 0 && r() < 0.75;
      const rating = rated ? (slow ? pick([2, 3, 3, 4]) : pick([4, 5, 5, 3])) : null;
      const conf = needsReview ? Number((0.42 + r() * 0.24).toFixed(2)) : Number((0.76 + r() * 0.22).toFixed(2));
      reports.push({
        id: ++reportId,
        code: nextCode(),
        issue_id: issueId,
        text: t.text,
        lang: t.lang,
        photo: null,
        media_id: null,
        lat: Number((lat + (r() - 0.5) * 0.002).toFixed(5)),
        lng: Number((lng + (r() - 0.5) * 0.002).toFixed(5)),
        address: `${district.name.uz}, ${street} koʻchasi`,
        contact: null,
        ai_source: needsReview ? "rules" : "demo",
        ai_model: needsReview ? "rules/local" : "demo/classifier",
        ai_confidence: conf,
        channel,
        rating,
        rating_comment: rating ? pick(RATING_COMMENTS) : null,
        created_at: new Date(at).toISOString(),
        is_demo: true,
      });
    }

    const agency = CATEGORIES[category].agency.ru;
    events.push({
      id: ++eventId,
      issue_id: issueId,
      status: "new",
      note: "Обращение принято, ИИ определил категорию и исполнителя",
      actor: "ai",
      created_at: new Date(createdAt).toISOString(),
    });

    const steps: Status[] =
      status === "new"
        ? []
        : status === "assigned"
          ? ["assigned"]
          : status === "in_progress"
            ? ["assigned", "in_progress"]
            : ["assigned", "in_progress", status];

    for (let s = 0; s < steps.length; s++) {
      const st = steps[s];
      const end = resolvedAt ?? updatedAt;
      const at = createdAt + ((end - createdAt) * (s + 1)) / (steps.length + 0.3);
      const note =
        st === "assigned"
          ? `Передано: ${agency}`
          : st === "in_progress"
            ? "Бригада выехала на место"
            : st === "resolved"
              ? "Работы выполнены, фотоотчёт приложен"
              : "Не относится к компетенции, перенаправлено заявителю";
      events.push({
        id: ++eventId,
        issue_id: issueId,
        status: st,
        note,
        actor: "operator",
        created_at: new Date(at).toISOString(),
      });
    }

    if (escalatedAt) {
      events.push({
        id: ++eventId,
        issue_id: issueId,
        status: null,
        note: "Срок сорван — проблема автоматически передана в хокимият области",
        actor: "system",
        created_at: new Date(escalatedAt).toISOString(),
      });
      outbox.push({
        id: ++outboxId,
        issue_id: issueId,
        channel: "telegram",
        status: "logged_local",
        payload: {
          issue_id: issueId,
          district: district.id,
          category,
          priority,
          title_ru: tpl.ru,
          report_count: reportsN,
          due_at: new Date(dueAt).toISOString(),
        },
        error: null,
        created_at: new Date(escalatedAt).toISOString(),
        sent_at: null,
      });
    }
  }

  return { issues, reports, events, outbox };
}

export async function seedDemo(tx: postgres.TransactionSql, nowMs: number = Date.now()) {
  const ds = buildDemoDataset(nowMs);

  const issueRows = ds.issues.map((x) => ({
    id: x.id,
    category: x.category,
    district: x.district,
    lat: x.lat,
    lng: x.lng,
    title_uz: x.title_uz,
    title_ru: x.title_ru,
    summary: x.summary,
    priority: x.priority,
    status: x.status,
    report_count: x.report_count,
    created_at: new Date(x.created_at),
    updated_at: new Date(x.updated_at),
    due_at: new Date(x.due_at),
    resolved_at: x.resolved_at ? new Date(x.resolved_at) : null,
    is_demo: x.is_demo,
    supporters: x.supporters,
    after_photo: x.after_photo,
    after_media_id: x.after_media_id,
    escalated_at: x.escalated_at ? new Date(x.escalated_at) : null,
    needs_review: x.needs_review,
    ai_model: x.ai_model,
    channel: x.channel,
  }));

  for (let i = 0; i < issueRows.length; i += 50) {
    await tx`insert into issues ${tx(issueRows.slice(i, i + 50) as never)}`;
  }

  const reportRows = ds.reports.map((x) => ({
    id: x.id,
    code: x.code,
    issue_id: x.issue_id,
    text: x.text,
    lang: x.lang,
    photo: x.photo,
    media_id: x.media_id,
    lat: x.lat,
    lng: x.lng,
    address: x.address,
    contact: x.contact,
    ai_source: x.ai_source,
    ai_model: x.ai_model,
    ai_confidence: x.ai_confidence,
    channel: x.channel,
    rating: x.rating,
    rating_comment: x.rating_comment,
    created_at: new Date(x.created_at),
    is_demo: x.is_demo,
  }));

  for (let i = 0; i < reportRows.length; i += 150) {
    await tx`insert into reports ${tx(reportRows.slice(i, i + 150) as never)}`;
  }

  const eventRows = ds.events.map((x) => ({
    id: x.id,
    issue_id: x.issue_id,
    status: x.status,
    note: x.note,
    actor: x.actor,
    created_at: new Date(x.created_at),
  }));

  for (let i = 0; i < eventRows.length; i += 150) {
    await tx`insert into events ${tx(eventRows.slice(i, i + 150) as never)}`;
  }

  if (ds.outbox.length > 0) {
    const outboxRows = ds.outbox.map((x) => ({
      id: x.id,
      issue_id: x.issue_id,
      channel: x.channel,
      status: x.status,
      payload: tx.json(x.payload as never),
      error: x.error,
      created_at: new Date(x.created_at),
      sent_at: x.sent_at ? new Date(x.sent_at) : null,
    }));
    await tx`insert into escalation_outbox ${tx(outboxRows as never)}`;
  }

  // Sync Postgres serial sequences to max id so subsequent inserts never collide.
  await tx`select setval(pg_get_serial_sequence('issues', 'id'), coalesce((select max(id) from issues), 1))`;
  await tx`select setval(pg_get_serial_sequence('reports', 'id'), coalesce((select max(id) from reports), 1))`;
  await tx`select setval(pg_get_serial_sequence('events', 'id'), coalesce((select max(id) from events), 1))`;
  await tx`select setval(pg_get_serial_sequence('escalation_outbox', 'id'), coalesce((select max(id) from escalation_outbox), 1))`;

  return ds;
}
