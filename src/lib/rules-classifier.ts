import { CATEGORIES, CATEGORY_IDS, type Category, type Priority } from "@/lib/domain";
import type { Analysis, Candidate } from "./ai";

// Token-start and token-end boundaries that are Unicode-aware and respect
// internal Uzbek apostrophes (e.g., yo'l, ko'cha, qorong'i, jo'mrak).
const B = "(?:^|[^\\p{L}\\p{N}'])";
const E = "(?=$|[^\\p{L}\\p{N}'])";

function rx(pattern: string): RegExp {
  return new RegExp(pattern, "iu");
}

function tokStart(stem: string): RegExp {
  return rx(`${B}(?:${stem})`);
}

function tokWord(word: string): RegExp {
  return rx(`${B}(?:${word})${E}`);
}

/**
 * Normalizes 2026 New Uzbek Latin (ö/ğ/ş/ç), classic Uzbek Latin apostrophe
 * variants, Cyrillic ё -> е, and strips standalone quote apostrophes so
 * internal Uzbek apostrophes stay glued to their words without breaking
 * token boundaries.
 */
export function normalizeForMatch(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/['ʻʼ`’‘´ʹ]/g, "'")
    .replace(/(?<!\p{L})'|(?<![og])'(?!\p{L})/gu, " ")
    .replace(/[öōõ]/g, "o'")
    .replace(/[ğḡ]/g, "g'")
    .replace(/ş/g, "sh")
    .replace(/ç/g, "ch")
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

type WeightedRule = {
  pattern: RegExp;
  weight: number;
  label: string;
};

const CATEGORY_RULES: Record<Exclude<Category, "other">, WeightedRule[]> = {
  gas: [
    // High-specificity phrases & organizations
    { pattern: tokStart("gaz\\s+hid"), weight: 3.2, label: "gaz hidi" },
    { pattern: tokStart("газ\\s+[ҳх]ид"), weight: 3.2, label: "газ ҳиди" },
    { pattern: tokStart("запах\\p{L}*\\s+газ"), weight: 3.2, label: "запах газа" },
    { pattern: tokStart("пахнет\\s+газ"), weight: 3.2, label: "пахнет газом" },
    { pattern: tokStart("газом\\s+пахн"), weight: 3.2, label: "газом пахнет" },
    { pattern: tokStart("утечк\\p{L}*\\s+газ"), weight: 3.2, label: "утечка газа" },
    { pattern: tokStart("gaz\\s+sizib"), weight: 3.2, label: "gaz sizib" },
    { pattern: tokStart("газ\\s+сизиб"), weight: 3.2, label: "газ сизиб" },
    { pattern: tokStart("(?:hududgaz|[ҳх]удудгаз|raygaz|райгаз|gorgaz|горгаз)"), weight: 3.0, label: "hududgaz" },
    { pattern: tokStart("(?:gazoprovod|газопровод|gazta'?minot|газтаъминот|газоснабж)"), weight: 3.0, label: "gaz ta'minoti" },
    // Core terms (token-start prevents "магазин" / "magazin" false positives; negative lookahead blocks gazeta/gazel)
    { pattern: tokStart("gaz(?!et|el)"), weight: 2.5, label: "gaz" },
    { pattern: tokStart("газ(?!ет|ел)"), weight: 2.5, label: "газ" },
    { pattern: tokWord("plit(?:a|asi|ani|ada|aga|adan|amiz|alar)"), weight: 2.2, label: "plita" },
    { pattern: tokWord("плит(?:а|ы|у|е|ой|ою)"), weight: 2.2, label: "плита" },
    { pattern: tokStart("koty?ol"), weight: 2.2, label: "kotyol" },
    { pattern: tokStart("котел|котл"), weight: 2.2, label: "котёл" },
    { pattern: tokStart("zangori\\s+olov|зангори\\s+олов|голубо\\p{L}*\\s+топлив"), weight: 2.4, label: "zangori olov" },
    { pattern: tokStart("suyultirilgan|суюлтирилган"), weight: 2.4, label: "suyultirilgan gaz" },
    { pattern: tokStart("(?:gaz\\s*)?ball?on|(?:газ\\s*)?баллон"), weight: 2.0, label: "gaz balloni" },
    { pattern: tokStart("metan|метан|propan|пропан"), weight: 2.0, label: "metan/propan" },
  ],

  electricity: [
    // High-specificity terms
    { pattern: tokStart("elektr|электр"), weight: 2.8, label: "elektr" },
    { pattern: tokStart("transformator|трансформат"), weight: 2.8, label: "transformator" },
    { pattern: tokStart("podstants|podstansiy|подстанц"), weight: 2.6, label: "podstansiya" },
    { pattern: tokStart("kuchlanish|кучланиш|напряжен"), weight: 2.6, label: "kuchlanish" },
    { pattern: tokStart("qisqa\\s+tutashuv|қисқа\\s+туташув|коротк\\p{L}*\\s+замыкан|замыкан"), weight: 2.8, label: "qisqa tutashuv" },
    // svet/свет: exclude svetofor / светофор and require token-start (blocks совет, рассвет, просвет)
    { pattern: tokWord("svet(?!ofor)(?:i|ni|ga|da|dan|siz|lar|imiz|ingiz)?"), weight: 2.6, label: "svet" },
    { pattern: tokWord("свет(?:а|у|ом|е|и|ни|га|да|дан|сиз|имиз)?"), weight: 2.6, label: "свет" },
    // tok/ток: exact word/declensions (blocks поток, сток, только, token)
    { pattern: tokWord("tok(?:i|ni|ga|da|dan|siz|lar)?"), weight: 2.3, label: "tok" },
    { pattern: tokWord("ток(?:а|у|ом|е|и|ни|дан|сиз)?"), weight: 2.3, label: "ток" },
    // Wiring / outlets / breakers (blocks водопровод because of token-start)
    { pattern: tokStart("проводк"), weight: 2.5, label: "проводка" },
    { pattern: tokWord("провод(?:а|ов|у|ом|е|ах|ами)?"), weight: 2.5, label: "провод" },
    { pattern: tokStart("rozetk|розетк|щиток|щитк|рубильник|автомат\\s+выби"), weight: 2.3, label: "rozetka/shield" },
    { pattern: tokStart("kabel|кабел"), weight: 2.0, label: "kabel" },
    { pattern: tokStart("sim(?:lar|i|ni)?\\s+(?:uzil|osil|ochiq|uchqun)|сим\\p{L}*\\s+узил"), weight: 2.4, label: "sim uzilgan" },
    { pattern: tokStart("hetk|[ҳх]этк|energosbit|энергосбыт|uzenergo"), weight: 2.6, label: "HETK" },
    // chiroq/чироқ indoors (lighting scores 3.5+ when ko'cha / street context is present)
    { pattern: tokStart("chiro[qg]|чиро[қкғг]"), weight: 2.0, label: "chiroq" },
    { pattern: tokStart("uchqun|уч[қк]ун|искр"), weight: 1.8, label: "uchqun/искры" },
  ],

  water: [
    // High-specificity phrases & organizations
    { pattern: tokStart("ichimlik\\s+suv|ичимлик\\s+сув|питьев\\p{L}*\\s+вод"), weight: 3.2, label: "ichimlik suvi" },
    { pattern: tokStart("vodoprovod|водопровод|водоснабж|водоканал|vodokanal"), weight: 3.0, label: "vodoprovod" },
    { pattern: tokStart("suvoqova|суво[қк]ова|suvta'?minot|сувтаъминот"), weight: 3.0, label: "suv ta'minoti" },
    // Core terms (water words ONLY — strictly excludes водитель, провод, завод, руководитель!)
    { pattern: tokStart("suv(?!enir)"), weight: 2.3, label: "suv" },
    { pattern: tokStart("сув(?!енир)"), weight: 2.3, label: "сув" },
    { pattern: tokWord("вод(?:а|ы|у|е|ой|ою|ичк\\p{L}*|н\\p{L}*|омер\\p{L}*|осток\\p{L}*|оотвед\\p{L}*|овоз\\p{L}*)?"), weight: 2.3, label: "вода" },
    { pattern: tokStart("quvur|[қк]увур"), weight: 2.4, label: "quvur" },
    { pattern: tokStart("jo'?mrak|ж[ўу]мрак"), weight: 2.5, label: "jo'mrak" },
    { pattern: tokWord("kran(?:i|dan|da|ni|ga|lar)?"), weight: 2.2, label: "kran" },
    { pattern: tokWord("кран(?:а|е|ом|ов|ы|у|да|дан)?"), weight: 2.2, label: "кран" },
    { pattern: tokStart("труб(?!к)"), weight: 2.2, label: "труба" },
    { pattern: tokStart("napor|напор"), weight: 2.2, label: "напор" },
    { pattern: tokStart("kanalizats|канализац|oqova|о[қк]ова"), weight: 2.5, label: "kanalizatsiya" },
    { pattern: tokStart("kolonk|колонк|колодец|колодц|artezian|артезиан|skvajin|скважин"), weight: 2.2, label: "kolonka/skvajina" },
    { pattern: tokStart("nasos|насос"), weight: 1.8, label: "nasos" },
    { pattern: tokStart("прорыв|прорвал|suv\\s+bos|сув\\s+бос|suv\\s+tosh|сув\\s+тош|затоп"), weight: 1.8, label: "прорыв/затопление" },
  ],

  heating: [
    // Multi-word hot water phrases outscore generic water (3.6 > 2.3)
    { pattern: tokStart("issiq\\s+suv|исси[қк]\\s+сув"), weight: 3.6, label: "issiq suv" },
    { pattern: tokStart("горяч\\p{L}*\\s+вод"), weight: 3.6, label: "горячая вода" },
    { pattern: tokStart("issiqlik|исси[қк]лик|теплоснабж|теплосет|teploset|teploenergo|теплоэнерго|котельн|koteln"), weight: 3.2, label: "issiqlik ta'minoti" },
    { pattern: tokStart("isitish|иситиш|otoplen|отоплен"), weight: 2.8, label: "isitish/отопление" },
    { pattern: tokStart("batarey|батаре|radiator|радиат"), weight: 2.6, label: "batareya/radiator" },
    { pattern: tokStart("нет\\s+тепла|холодн\\p{L}*\\s+батаре|в\\s+квартир\\p{L}*\\s+холод|холодно\\s+в\\s+квартир|uy\\s+sovuq|уй\\s+сову[қк]|kvartira\\s+sovuq"), weight: 2.6, label: "sovuq uy" },
  ],

  roads: [
    { pattern: tokStart("asfalt|асфальт"), weight: 2.8, label: "asfalt" },
    { pattern: tokStart("trotuar|тротуар"), weight: 2.8, label: "trotuar" },
    { pattern: tokStart("svetofor|светофор"), weight: 3.0, label: "svetofor" },
    { pattern: tokStart("chuqur|чу[қк]ур|o'?ydim|ўйдим"), weight: 2.6, label: "chuqur" },
    // Russian "яма/ямы/ямка/ямочный/ям": token-start strictly excludes семья, прямо, время, память!
    { pattern: tokWord("ям(?:а|ы|у|е|ой|ах|ами|ам|к\\p{L}*|очн\\p{L}*)?"), weight: 2.6, label: "яма" },
    { pattern: tokWord("yo'l(?:i|da|ga|ni|dan|lar|lari|larni|larda|imiz|dagi|ak)?"), weight: 2.5, label: "yo'l" },
    { pattern: tokWord("йўл(?:и|да|га|ни|дан|лар|лари|ларни|ларда|ак)?"), weight: 2.5, label: "йўл" },
    { pattern: tokStart("avtoyo'l|автойўл|trassa|трасс|shosse|шоссе"), weight: 2.5, label: "trassa" },
    { pattern: tokStart("дорог|дорож"), weight: 2.5, label: "дорога" },
    { pattern: tokStart("ko'?prik|к[ўу]прик"), weight: 2.4, label: "ko'prik" },
    { pattern: tokWord("мост(?:а|у|е|ом|ов|ы|ах)?"), weight: 2.4, label: "мост" },
    { pattern: tokStart("пешеход|piyoda|пиеда|пиёда|зебр|перекрест|chorra[hx]|чорра[ҳх]"), weight: 2.4, label: "piyoda/chorraha" },
    { pattern: tokStart("bordyur|бордюр|выбоин|колдобин|проезж|обочин"), weight: 2.4, label: "yo'l qoplamasi" },
    { pattern: tokWord("люк(?:а|е|и|ов)?|lyuk(?:i|lar)?"), weight: 2.2, label: "lyuk" },
  ],

  waste: [
    { pattern: tokStart("chiqindi|чи[қк]инди"), weight: 2.8, label: "chiqindi" },
    { pattern: tokStart("axlat|ахлат"), weight: 2.8, label: "axlat" },
    { pattern: tokStart("musor|мусор"), weight: 2.8, label: "musor" },
    { pattern: tokStart("konteyner|контейнер"), weight: 2.6, label: "konteyner" },
    { pattern: tokStart("svalk|свалк|pomoyk|помойк"), weight: 2.8, label: "svalka" },
    { pattern: tokStart("toza\\s+hudud|тоза\\s+[ҳх]удуд|maxsustrans|махсустранс|sanitar|санитар"), weight: 2.8, label: "sanitar tozalash" },
    { pattern: tokStart("отход|вывоз\\p{L}*\\s+мусор|мусоровоз"), weight: 2.5, label: "отходы" },
    { pattern: tokWord("урн(?:а|ы|у|е|ой)?"), weight: 1.8, label: "урна" },
    { pattern: tokStart("sassiq|сасси[қк]|воня|вонь"), weight: 1.4, label: "sassiq/вонь" },
  ],

  lighting: [
    // Street-lighting phrases outscore generic electricity "chiroq" (3.6 > 2.0)
    { pattern: tokStart("ko'?cha\\p{L}*\\s+chiro|к[ўу]ча\\p{L}*\\s+чиро"), weight: 3.6, label: "ko'cha chiroq" },
    { pattern: tokStart("уличн\\p{L}*\\s+(?:освещ|фонар|свет)"), weight: 3.6, label: "уличное освещение" },
    { pattern: tokStart("на\\s+улиц\\p{L}*\\s+(?:темно|нет\\s+света|не\\s+гор)"), weight: 3.2, label: "на улице темно" },
    { pattern: tokStart("ko'?chada\\s+(?:qorong'?i|chiroq|yorug')|к[ўу]чада\\s+(?:[қк]орон[ғг]и|чиро[қк])"), weight: 3.4, label: "ko'chada qorong'i" },
    { pattern: tokStart("tungi\\s+yorit|тунги\\s+ерит|ночн\\p{L}*\\s+освещ"), weight: 3.0, label: "tungi yoritish" },
    { pattern: tokStart("fonar|фонар|svetilnik|светильник"), weight: 2.8, label: "fonar" },
    { pattern: tokStart("yoritish|еритиш|ёритиш|yoritil|еритил|освещ"), weight: 2.8, label: "yoritish/освещение" },
    { pattern: tokStart("qorong'?[iu]|[қк]орон[ғг][иу]"), weight: 2.4, label: "qorong'i" },
    { pattern: tokWord("темн(?:о|ота|оты|оту|оте|ый|ая|ое|ые)"), weight: 2.2, label: "темно" },
    { pattern: tokStart("projektor|прожектор|simyog'och|симе[ғг]оч"), weight: 2.0, label: "projektor/stolba" },
  ],

  housing: [
    { pattern: tokStart("lift|лифт"), weight: 2.8, label: "lift" },
    { pattern: tokStart("podyez|podezd|подъезд|подезд"), weight: 2.8, label: "podyezd" },
    { pattern: tokStart("podval|подвал|yerto'?la|ерт[ўу]ла"), weight: 2.8, label: "podval" },
    { pattern: tokStart("xujmsh|[ҳх]ужмш|tsj|тсж|shirkat|ширкат|domkom|домком"), weight: 3.0, label: "XUJMSh/TSJ" },
    { pattern: tokStart("boshqaruv\\s+kompaniy|бош[қк]арув\\s+компания|управляющ\\p{L}*\\s+компан"), weight: 2.8, label: "boshqaruv kompaniyasi" },
    { pattern: tokStart("крыш|кровл|chakka|чакка"), weight: 2.8, label: "tom/крыша" },
    // Uzbek roof "tom" (Latin) and declined Cyrillic forms — NEVER matches Russian "в том числе"
    { pattern: tokWord("tom(?:i|ni|da|dan|ga|imiz)?"), weight: 2.6, label: "tom" },
    { pattern: tokWord("том(?:и|ни|да|дан|га|имиз)"), weight: 2.6, label: "том" },
    { pattern: tokStart("ko'?p\\s+qavatli|к[ўу]п\\s+[қк]аватли|многоэтаж"), weight: 2.2, label: "ko'p qavatli uy" },
    // Uzbek colloquial "dom" for apartment block (moderate weight so "domda svet yo'q" stays electricity)
    { pattern: tokWord("dom(?:i|da|ni|ga|dan|imiz|lar|larda)?"), weight: 1.4, label: "dom" },
    { pattern: tokStart("лестниц|чердак|cherdak|фасад|fasad|домофон|domofon|мусоропровод"), weight: 2.2, label: "dom infratuzilmasi" },
  ],
};

const URGENT_RULES: Array<{ pattern: RegExp; reason: string }> = [
  // Gas leak / explosion risk
  { pattern: tokStart("gaz\\s+hid|газ\\s+[ҳх]ид|запах\\p{L}*\\s+газ|пахнет\\s+газ|газом\\s+пахн|утечк\\p{L}*\\s+газ|gaz\\s+sizib|газ\\s+сизиб|portlash|портлаш|взрыв"), reason: "утечка/запах газа" },
  // Sparking / live / downed wires
  { pattern: tokStart("uchqun|уч[қк]ун|искр|tok\\s+ur|ток\\s+ур|ударил\\p{L}*\\s+ток|бьет\\s+ток|оборван\\p{L}*\\s+провод|оголен\\p{L}*\\s+провод|sim\\s+uzil|сим\\s+узил"), reason: "искрение или оголённые провода" },
  // Burst pipe / flooding
  { pattern: tokStart("yorild|yorilg|ерилд|ерилг|прорыв|прорвал|затоп|suv\\s+bos|сув\\s+бос|suv\\s+tosh|сув\\s+тош|залива\\p{L}*\\s+(?:подвал|квартир|подъезд|дом|улиц)"), reason: "прорыв или затопление" },
  // Fire / smoke
  { pattern: tokStart("yong'?in|ен[ғг]ин|пожар|yonib|ениб|горит|загорел|дымит|tutun|тутун"), reason: "возгорание или пожар" },
  // Oxygen / medical equipment / life-critical
  { pattern: tokStart("kislorod|кислород|dializ|диализ|реанимац|hayot\\p{L}*\\s+xavf|жизн\\p{L}*\\s+опасн"), reason: "угроза жизни или медоборудование" },
  { pattern: tokWord("ивл"), reason: "аппарат ИВЛ" },
  // Dog bites / aggressive animal attacks
  { pattern: tokStart("tishlab|тишлаб|покусал|укусил|напал\\p{L}*\\s+собак|it\\s+(?:tishla|hujum|talad)|ит\\s+(?:тишла|[ҳх]ужум|талад)"), reason: "нападение животных" },
  // Collapse / fall into open manhole
  { pattern: tokStart("обруш|qulab|[қк]улаб|упал\\p{L}*\\s+в\\s+(?:люк|яму|колодец)|chuqurga\\s+tush"), reason: "обрушение или прямая опасность" },
];

const HIGH_RULES: Array<{ pattern: RegExp; reason: string }> = [
  // Children / schools / kindergartens
  { pattern: tokWord("bola(?:lar|m|miz|si|ni|ga|dan|larga)?"), reason: "затронуты дети" },
  { pattern: tokWord("бола(?:лар|м|миз|си|ни|га|дан|ларга)?"), reason: "затронуты дети" },
  { pattern: tokWord("дет(?:и|ей|ям|ьми|ях|ск\\p{L}*)"), reason: "затронуты дети" },
  { pattern: tokStart("ребен|малыш|младен|chaqaloq|ча[қк]ало[қк]|maktab|мактаб|школ|bog'?cha|бо[ғг]ча|детсад|садик"), reason: "затронуты дети или соцобъект" },
  // Elderly
  { pattern: tokStart("keksa|кекса|qariya|[қк]ария|пожил|пенсионер|бабушк|дедушк|старик|старуш"), reason: "затронуты пожилые люди" },
  // Disabled / bedridden patients
  { pattern: tokStart("nogiron|ногирон|инвалид|колясоч|лежач|bemor|бемор"), reason: "затронуты люди с инвалидностью или больные" },
  // Week+ / month+ duration
  { pattern: tokStart("hafta|[ҳх]афта|недел"), reason: "проблема длится больше недели" },
  { pattern: tokWord("(?:bir|ikki|uch|to'rt|besh|necha|ko'p|\\d+)\\s+oy"), reason: "проблема длится месяцами" },
  { pattern: tokStart("oydan\\s+(?:beri|oshiq|ortiq)|oylar|ойдан\\s+бери|ойлар|месяц"), reason: "проблема длится больше месяца" },
  { pattern: tokWord("(?:бир|икки|уч|\\d+)\\s+ой"), reason: "проблема длится месяцами" },
  { pattern: tokStart("yil(?:dan|lar)|год(?:а|ов)?\\s+(?:нет|не\\s+работ|ждем|прош)"), reason: "длительная проблема" },
  // Whole neighborhood / many residents
  { pattern: tokStart("butun\\s+(?:mahalla|ko'cha|qishloq|dom|tuman)|бутун\\s+(?:ма[ҳх]алла|к[ўу]ча|[қк]ишло[қк]|дом)"), reason: "затронуто много жителей" },
  { pattern: tokStart("вес[ья]\\s+(?:дом|двор|район|квартал|поселок|улиц|махалл)|все\\s+жител|много\\s+семей|несколько\\s+домов"), reason: "затронуто много жителей" },
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function analyzeByRules(text: string, place?: string | null): Analysis {
  const normalized = normalizeForMatch(text);

  let best: Category = "other";
  let bestScore = 0;
  let secondBest: Category | null = null;
  let secondBestScore = 0;
  let bestLabels: string[] = [];

  for (const cat of CATEGORY_IDS) {
    if (cat === "other") continue;
    const rules = CATEGORY_RULES[cat];
    let score = 0;
    const matched: string[] = [];
    for (const rule of rules) {
      if (rule.pattern.test(normalized)) {
        score += rule.weight;
        matched.push(rule.label);
      }
    }
    if (score > bestScore) {
      secondBest = best === "other" ? null : best;
      secondBestScore = bestScore;
      bestScore = score;
      best = cat;
      bestLabels = matched;
    } else if (score > secondBestScore) {
      secondBest = cat;
      secondBestScore = score;
    }
  }

  const urgentHit = URGENT_RULES.find((r) => r.pattern.test(normalized));
  const highHit = urgentHit ? undefined : HIGH_RULES.find((r) => r.pattern.test(normalized));
  const priority: Priority = urgentHit ? "urgent" : highHit ? "high" : "normal";

  let confidence: number;
  if (bestScore === 0) {
    confidence = 0.35;
  } else {
    const rawConf = 0.45 + bestScore * 0.08;
    const ambiguityPenalty = secondBestScore > 0 && bestScore - secondBestScore < 1.5 ? 0.1 : 0;
    confidence = Math.round(clamp(rawConf - ambiguityPenalty, 0.4, 0.85) * 100) / 100;
  }

  const cleanText = text.trim().replace(/\s+/g, " ");
  const summaryBody =
    place && !normalized.includes(normalizeForMatch(place))
      ? `${place}: ${cleanText}`
      : cleanText;
  const summary = (summaryBody || CATEGORIES[best].name.ru).slice(0, 320);

  const priorityReason = urgentHit
    ? `; срочно (${urgentHit.reason})`
    : highHit
      ? `; высокий приоритет (${highHit.reason})`
      : "";
  const reason =
    bestScore === 0
      ? `Ключевые слова не найдены, требуется проверка диспетчера${priorityReason}`.slice(0, 200)
      : `Классифицировано по правилам (${bestLabels.slice(0, 3).join(", ")})${priorityReason}`.slice(0, 200);

  return {
    category: best,
    secondary_category: secondBest && secondBestScore >= 2.4 && secondBest !== best ? secondBest : null,
    priority,
    title_uz: CATEGORIES[best].name.uz.slice(0, 80),
    title_ru: CATEGORIES[best].name.ru.slice(0, 80),
    summary,
    confidence,
    source: "rules",
    model: "rules/local",
    reason,
  };
}

export function findDuplicateByRules(category: Category, candidates: Candidate[]): number | null {
  if (candidates.length === 0) return null;
  // Without a model, "other" is too broad to merge on distance alone.
  if (category === "other") return null;
  const same = candidates.filter((c) => c.category === category && c.distance_m < 250);
  if (same.length === 0) return null;
  same.sort((a, b) => a.distance_m - b.distance_m);
  return same[0].id;
}
