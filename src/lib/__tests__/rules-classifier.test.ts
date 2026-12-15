import { describe, expect, it } from "vitest";
import { analyzeByRules, findDuplicateByRules } from "@/lib/rules-classifier";

describe("rules-classifier: substring false-positive protection", () => {
  it("does not misclassify 'магазин' as gas", () => {
    const res = analyzeByRules("В магазине нет хлеба");
    expect(res.category).not.toBe("gas");
    expect(res.category).toBe("other");
    expect(res.confidence).toBe(0.35);
    expect(res.source).toBe("rules");
    expect(res.model).toBe("rules/local");
  });

  it("does not misclassify 'семья', 'прямо', or 'время' as roads ('ям')", () => {
    expect(analyzeByRules("Моя семья живёт здесь").category).not.toBe("roads");
    expect(analyzeByRules("Прямо сейчас нет времени").category).not.toBe("roads");
    expect(analyzeByRules("Моя семья живёт здесь").category).toBe("other");
  });

  it("does not misclassify 'водитель' or 'завод' as water ('вод')", () => {
    expect(analyzeByRules("Водитель автобуса нагрубил").category).not.toBe("water");
    expect(analyzeByRules("Завод шумит после полуночи").category).not.toBe("water");
    expect(analyzeByRules("Водитель автобуса нагрубил").category).toBe("other");
  });

  it("does not misclassify 'совет' as electricity ('свет')", () => {
    const res = analyzeByRules("Совет махалли не отвечает");
    expect(res.category).not.toBe("electricity");
    expect(res.category).toBe("other");
  });

  it("does not misclassify Russian 'в том числе' as housing ('tom')", () => {
    const res = analyzeByRules("В том числе просим обратить внимание на расписание автобусов");
    expect(res.category).not.toBe("housing");
  });
});

describe("rules-classifier: multilingual true-positive classification", () => {
  it("classifies Uzbek Latin complaints with various apostrophe forms", () => {
    expect(analyzeByRules("Mahallamizda ertalabdan beri svet yo'q, transformator o'chgan").category).toBe("electricity");
    expect(analyzeByRules("Joʻmrakdan ichimlik suvi umuman kelmayapti, napor yoʻq").category).toBe("water");
    expect(analyzeByRules("Gaz bosimi juda past, plita yonmayapti").category).toBe("gas");
    expect(analyzeByRules("Uyimizda issiq suv va isitish tizimi ishlamayapti, batareya sovuq").category).toBe("heating");
    expect(analyzeByRules("Asosiy yoʻlda katta chuqur bor, asfalt buzilgan").category).toBe("roads");
    expect(analyzeByRules("Konteyner toʻlib ketgan, chiqindi olib ketilmayapti").category).toBe("waste");
    expect(analyzeByRules("Koʻcha chiroqlari yonmayapti, kechqurun juda qorongʻi").category).toBe("lighting");
    expect(analyzeByRules("9-qavatli domda lift ishlamayapti, tomdan chakka oʻtyapti").category).toBe("housing");
  });

  it("classifies Uzbek Cyrillic complaints", () => {
    expect(analyzeByRules("Маҳаллада электр йўқ, кучланиш жуда паст").category).toBe("electricity");
    expect(analyzeByRules("Ичимлик суви қувуридан сув оқмаяпти").category).toBe("water");
    expect(analyzeByRules("Газ таъминоти узилган, котёл ёнмаяпти").category).toBe("gas");
    expect(analyzeByRules("Кўча чироқлари ёнмайди, кечаси қоронғи").category).toBe("lighting");
    expect(analyzeByRules("Йўлда катта чуқур бор, асфальт синган").category).toBe("roads");
    expect(analyzeByRules("Ахлат ва чиқинди бир ҳафтадан бери олинмайди").category).toBe("waste");
    expect(analyzeByRules("Подъездда лифт бузилган, ширкат жавоб бермаяпти").category).toBe("housing");
  });

  it("classifies Russian complaints", () => {
    expect(analyzeByRules("Нет электричества в доме, выбивает щиток").category).toBe("electricity");
    expect(analyzeByRules("Отключили питьевую воду, нет напора в водопроводе").category).toBe("water");
    expect(analyzeByRules("Нет газа в плите, горгаз не отвечает").category).toBe("gas");
    expect(analyzeByRules("Холодные батареи, нет отопления и горячей воды").category).toBe("heating");
    expect(analyzeByRules("Огромная яма на дороге и не работает светофор").category).toBe("roads");
    expect(analyzeByRules("Мусор не вывозят, стихийная свалка у контейнеров").category).toBe("waste");
    expect(analyzeByRules("Не горят уличные фонари, на улице темно").category).toBe("lighting");
    expect(analyzeByRules("В подъезде не работает лифт и течёт крыша").category).toBe("housing");
  });

  it("classifies Surzhyk / mixed colloquial complaints", () => {
    expect(analyzeByRules("Domda svet yo'q, transformator ishlamayapti").category).toBe("electricity");
    expect(analyzeByRules("Krandan suv kelmayapti, napor umuman yo'q").category).toBe("water");
    expect(analyzeByRules("Podyezd oldida musor to'lib ketgan, konteyner yo'q").category).toBe("waste");
    expect(analyzeByRules("Ko'chada fonar yonmaydi, kechqurun ochen temno").category).toBe("lighting");
  });

  it("classifies 2026 New Uzbek Latin (Ö/ö, Ğ/ğ, Ş/ş, Ç/ç) complaints accurately", () => {
    expect(analyzeByRules("Köçada çiroq yonmayapti, keçasiga juda qoronği").category).toBe("lighting");
    expect(analyzeByRules("Çiqindi olib ketilmayapti, konteyner tölib ketgan").category).toBe("waste");
    expect(analyzeByRules("Yölda katta çuqur bor, asfalt buzilgan").category).toBe("roads");

    const gasUrgent = analyzeByRules("Farğonada gaz hidi kelyapti, quvurdan sizib çiqyapti");
    expect(gasUrgent.category).toBe("gas");
    expect(gasUrgent.priority).toBe("urgent");
  });
});

describe("rules-classifier: priority triggers and confidence", () => {
  it("triggers urgent priority for life-safety hazards", () => {
    expect(analyzeByRules("В подъезде сильный запах газа").priority).toBe("urgent");
    expect(analyzeByRules("Mahallada gaz hidi kelyapti, quvurdan sizib chiqyapti").priority).toBe("urgent");
    expect(analyzeByRules("Искрит проводка на столбе, оборван провод").priority).toBe("urgent");
    expect(analyzeByRules("Прорвало трубу, заливает подвал дома").priority).toBe("urgent");
    expect(analyzeByRules("Нет света, дома человек на кислородном аппарате").priority).toBe("urgent");
    expect(analyzeByRules("Бродячая собака покусала прохожего").priority).toBe("urgent");
  });

  it("triggers high priority for vulnerable groups, schools, and week+/month+ duration", () => {
    expect(analyzeByRules("Около школы не горят уличные фонари").priority).toBe("high");
    expect(analyzeByRules("Пожилая бабушка осталась без отопления").priority).toBe("high");
    expect(analyzeByRules("Инвалид не может проехать из-за ямы на тротуаре").priority).toBe("high");
    expect(analyzeByRules("Две недели не вывозят мусор со двора").priority).toBe("high");
    expect(analyzeByRules("Ikki oydan beri koʻchada suv yoʻq").priority).toBe("high");
  });

  it("assigns normal priority and calibrated confidence for routine issues", () => {
    const res = analyzeByRules("На улице Навои перегорел один уличный фонарь", "г. Фергана, Ферганская область");
    expect(res.category).toBe("lighting");
    expect(res.priority).toBe("normal");
    expect(res.confidence).toBeGreaterThanOrEqual(0.4);
    expect(res.confidence).toBeLessThanOrEqual(0.85);
    expect(res.summary).toContain("г. Фергана, Ферганская область");
  });

  it("finds closest matching duplicate within 250m by rules", () => {
    const dup = findDuplicateByRules("water", [
      { id: 10, category: "roads", title_ru: "Яма", summary: "Яма", distance_m: 20 },
      { id: 11, category: "water", title_ru: "Вода", summary: "Нет воды", distance_m: 180 },
      { id: 12, category: "water", title_ru: "Труба", summary: "Утечка", distance_m: 90 },
      { id: 13, category: "water", title_ru: "Дальняя", summary: "Далеко", distance_m: 350 },
    ]);
    expect(dup).toBe(12);

    const none = findDuplicateByRules("gas", [
      { id: 14, category: "gas", title_ru: "Газ", summary: "Далеко", distance_m: 260 },
    ]);
    expect(none).toBeNull();
  });
});

describe("rules-classifier: duplicates only within one category", () => {
  it("never merges an 'other' complaint on distance alone", () => {
    expect(findDuplicateByRules("other", [{ id: 1, category: "other", title_ru: "", summary: "", distance_m: 20 }])).toBeNull();
  });
  it("does not merge a complaint into a nearby issue of another category", () => {
    expect(findDuplicateByRules("electricity", [{ id: 2, category: "waste", title_ru: "", summary: "", distance_m: 20 }])).toBeNull();
  });
});
