import { describe, expect, it } from "vitest";
import {
  ALLOWED_TRANSITIONS,
  CATEGORIES,
  DISTRICTS,
  FERGANA_DISTRICTS,
  OTHER_REGIONS,
  REGION_SELECTORS,
  STATUSES,
  canTransition,
  haversineMeters,
  isFerganaDistrict,
  isWithinUzbekistan,
  nearestDistrict,
  pickLang,
  placeLabel,
  slaHours,
  type Status,
} from "@/lib/domain";
import { toClassicUzbekLatin, toNewUzbekLatin } from "@/lib/uz-script";

const ALL_STATUSES = Object.keys(STATUSES) as Status[];

describe("domain: status state machine (canTransition)", () => {
  it("matches ALLOWED_TRANSITIONS for every (from, to) pair", () => {
    for (const from of ALL_STATUSES) {
      const allowed = new Set(ALLOWED_TRANSITIONS[from]);
      for (const to of ALL_STATUSES) {
        expect(canTransition(from, to), `${from} -> ${to}`).toBe(allowed.has(to));
      }
    }
  });

  it("blocks invalid shortcuts and self-transitions", () => {
    expect(canTransition("new", "resolved")).toBe(false);
    expect(canTransition("new", "new")).toBe(false);
    expect(canTransition("resolved", "new")).toBe(false);
    expect(canTransition("resolved", "rejected")).toBe(false);
    expect(canTransition("rejected", "resolved")).toBe(false);
    expect(canTransition("rejected", "in_progress")).toBe(false);
  });

  it("lets an agency return a problem and the hokimiyat send it back", () => {
    expect(canTransition("assigned", "new")).toBe(true);
    expect(canTransition("in_progress", "new")).toBe(true);
    expect(canTransition("resolved", "assigned")).toBe(true);
  });

  it("allows valid operational transitions including reopen paths", () => {
    expect(canTransition("new", "assigned")).toBe(true);
    expect(canTransition("new", "in_progress")).toBe(true);
    expect(canTransition("new", "rejected")).toBe(true);
    expect(canTransition("assigned", "in_progress")).toBe(true);
    expect(canTransition("assigned", "resolved")).toBe(true);
    expect(canTransition("in_progress", "resolved")).toBe(true);
    expect(canTransition("resolved", "in_progress")).toBe(true);
    expect(canTransition("rejected", "new")).toBe(true);
  });
});

describe("domain: All-Uzbekistan geography & nearestDistrict", () => {
  it("contains 19 Fergana districts, 13 other regions, 32 total districts, and 14 region selectors", () => {
    expect(FERGANA_DISTRICTS).toHaveLength(19);
    expect(OTHER_REGIONS).toHaveLength(13);
    expect(DISTRICTS).toHaveLength(32);
    expect(REGION_SELECTORS).toHaveLength(14);
    expect(REGION_SELECTORS.some((r) => r.id === "fergana")).toBe(true);
  });

  it("disambiguates Fergana pairs: Quva vs Quvasoy and Fergana city vs Fergana district", () => {
    // Quva district vs Quvasoy city (~40 km apart)
    expect(nearestDistrict(40.522, 72.072)).toBe("quva");
    expect(nearestDistrict(40.515, 72.065)).toBe("quva");
    expect(nearestDistrict(40.297, 71.98)).toBe("quvasoy-sh");
    expect(nearestDistrict(40.305, 71.975)).toBe("quvasoy-sh");

    // Fergana city vs Fergana district
    expect(nearestDistrict(40.386, 71.786)).toBe("fargona-sh");
    expect(nearestDistrict(40.375, 71.78)).toBe("fargona-sh");
    expect(nearestDistrict(40.18, 71.73)).toBe("fargona-t");
    expect(nearestDistrict(40.19, 71.725)).toBe("fargona-t");

    // Other Fergana hubs
    expect(nearestDistrict(40.471, 71.724)).toBe("margilon-sh");
    expect(nearestDistrict(40.528, 70.943)).toBe("qoqon-sh");
    expect(nearestDistrict(39.965, 71.13)).toBe("sox");
  });

  it("maps major Uzbekistan anchor cities to their exact regions", () => {
    // Tashkent city vs Chirchik (Tashkent region)
    expect(nearestDistrict(41.2995, 69.2401)).toBe("toshkent-sh");
    expect(nearestDistrict(41.4689, 69.5822)).toBe("toshkent-v"); // Chirchik
    expect(nearestDistrict(41.0167, 70.1436)).toBe("toshkent-v"); // Angren

    // Samarkand (Urgut)
    expect(nearestDistrict(39.4022, 67.2431)).toBe("samarqand"); // Urgut

    // Kashkadarya (Shakhrisabz)
    expect(nearestDistrict(39.0578, 66.8342)).toBe("qashqadaryo"); // Shakhrisabz

    // Surkhandarya (Denau)
    expect(nearestDistrict(38.2675, 67.8989)).toBe("surxondaryo"); // Denau

    // Navoiy (Zarafshan)
    expect(nearestDistrict(41.5764, 64.2056)).toBe("navoiy"); // Zarafshan

    // Khorezm (Khiva)
    expect(nearestDistrict(41.3783, 60.3639)).toBe("xorazm"); // Khiva

    // Karakalpakstan (Muynak & Beruni)
    expect(nearestDistrict(43.7683, 59.0214)).toBe("qoraqalpogiston"); // Muynak
    expect(nearestDistrict(41.6911, 60.7525)).toBe("qoraqalpogiston"); // Beruni
  });

  it("accounts for cos(lat) longitude shrinkage near northern latitudes", () => {
    // At lat ~41.5°, 1° longitude is ~83 km vs ~111 km for 1° latitude.
    // Point near Beruni (41.6911, 60.7525) vs Urgench/Xorazm (41.55, 60.6333):
    // slightly east of Beruni at 41.69, 60.76 is closer to Beruni than Xorazm.
    expect(nearestDistrict(41.69, 60.76)).toBe("qoraqalpogiston");
    // Verify haversineMeters sanity between Quva and Quvasoy (~25-30 km)
    const dist = haversineMeters(40.522, 72.072, 40.297, 71.98);
    expect(dist).toBeGreaterThan(20_000);
    expect(dist).toBeLessThan(35_000);
  });
});

describe("domain: placeLabel", () => {
  it("appends Fergana Region only for the 19 Fergana districts", () => {
    for (const d of FERGANA_DISTRICTS) {
      expect(isFerganaDistrict(d.id)).toBe(true);
      expect(placeLabel(d.id, "ru")).toContain("Ферганская область");
      expect(placeLabel(d.id, "uz")).toContain("Fargʻona viloyati");
    }
    expect(placeLabel("quva", "ru")).toBe("Кувинский р-н, Ферганская область");
    expect(placeLabel("quva", "uz")).toBe("Quva tumani, Fargʻona viloyati");
  });

  it("never appends Fergana Region for the other 13 regions of Uzbekistan", () => {
    for (const r of OTHER_REGIONS) {
      expect(isFerganaDistrict(r.id)).toBe(false);
      expect(placeLabel(r.id, "ru")).not.toContain("Ферганская область");
      expect(placeLabel(r.id, "uz")).not.toContain("Fargʻona viloyati");
      expect(placeLabel(r.id, "ru")).toBe(r.name.ru);
      expect(placeLabel(r.id, "uz")).toBe(r.name.uz);
    }
  });
});

describe("domain: isWithinUzbekistan bounds (37.1–45.6, 55.9–73.2)", () => {
  it("accepts coordinates inside and on the borders of Uzbekistan", () => {
    expect(isWithinUzbekistan(40.386, 71.786)).toBe(true); // Fergana
    expect(isWithinUzbekistan(41.2995, 69.2401)).toBe(true); // Tashkent
    expect(isWithinUzbekistan(43.7683, 59.0214)).toBe(true); // Muynak
    expect(isWithinUzbekistan(37.1, 55.9)).toBe(true); // SW bound
    expect(isWithinUzbekistan(45.6, 73.2)).toBe(true); // NE bound
  });

  it("rejects coordinates outside Uzbekistan or non-finite values", () => {
    expect(isWithinUzbekistan(37.09, 67.2)).toBe(false);
    expect(isWithinUzbekistan(45.61, 67.2)).toBe(false);
    expect(isWithinUzbekistan(41.0, 55.89)).toBe(false);
    expect(isWithinUzbekistan(41.0, 73.21)).toBe(false);
    expect(isWithinUzbekistan(55.7558, 37.6173)).toBe(false); // Moscow
    expect(isWithinUzbekistan(0, 0)).toBe(false);
    expect(isWithinUzbekistan(Number.NaN, 71.7)).toBe(false);
    expect(isWithinUzbekistan(40.3, Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe("domain: slaHours", () => {
  it("returns base SLA for normal priority", () => {
    expect(slaHours("gas", "normal")).toBe(CATEGORIES.gas.sla);
    expect(slaHours("electricity", "normal")).toBe(24);
    expect(slaHours("waste", "normal")).toBe(48);
    expect(slaHours("lighting", "normal")).toBe(72);
    expect(slaHours("roads", "normal")).toBe(168);
  });

  it("shortens SLA for high priority with a 12h floor", () => {
    expect(slaHours("gas", "high")).toBe(12);
    expect(slaHours("electricity", "high")).toBe(14);
    expect(slaHours("waste", "high")).toBe(29);
    expect(slaHours("lighting", "high")).toBe(43);
    expect(slaHours("roads", "high")).toBe(101);
  });

  it("caps SLA at 12h for urgent priority", () => {
    expect(slaHours("gas", "urgent")).toBe(12);
    expect(slaHours("electricity", "urgent")).toBe(12);
    expect(slaHours("roads", "urgent")).toBe(12);
    expect(slaHours("other", "urgent")).toBe(12);
  });
});

describe("uz-script & domain: 2026 New Uzbek Latin (uz_new)", () => {
  it("transliterates classic Uzbek Latin to 2026 New Uzbek Latin while preserving case, tutuq, sʼh, codes, URLs & brands", () => {
    expect(toNewUzbekLatin("Oʻzbekiston, Fargʻona, Toshkent shahri, Chilonzor")).toBe(
      "Özbekiston, Farğona, Toşkent şahri, Çilonzor",
    );
    expect(toNewUzbekLatin("O'zbekiston, G'ijduvon, SHAHAR, CHIQINDI")).toBe(
      "Özbekiston, Ğijduvon, ŞAHAR, ÇIQINDI",
    );
    // Preserves tutuq belgisi (ʼ U+02BC), sʼh/s'h, and ng
    expect(toNewUzbekLatin("maʼlumot, masʼul, taʼminot, sunʼiy, isʼhoq, as'hob, rang")).toBe(
      "maʼlumot, masʼul, taʼminot, sunʼiy, isʼhoq, as'hob, rang",
    );
    // Preserves tracking codes, URLs, and tech/brand tokens
    expect(
      toNewUzbekLatin("Kod MJ-SHCH99: https://murojaat.uz/track/MJ-SHCH99 (Postgres, JSON, Telegram, OpenRouter, SLA, QR)"),
    ).toBe(
      "Kod MJ-SHCH99: https://murojaat.uz/track/MJ-SHCH99 (Postgres, JSON, Telegram, OpenRouter, SLA, QR)",
    );
  });

  it("normalizes 2026 New Uzbek Latin back to classic Uzbek Latin with case preservation", () => {
    expect(toClassicUzbekLatin("Özbekiston, Farğona, Toşkent şahri, Çilonzor")).toBe(
      "Oʻzbekiston, Fargʻona, Toshkent shahri, Chilonzor",
    );
    expect(toClassicUzbekLatin("ŞAHAR ÇIQINDI ĞIJDUVON ÖZBEKISTON")).toBe(
      "SHAHAR CHIQINDI GʻIJDUVON OʻZBEKISTON",
    );
    expect(toClassicUzbekLatin("yōl ğaz")).toBe("yoʻl gʻaz");
  });

  it("supports pickLang and placeLabel in uz_new", () => {
    expect(pickLang({ uz: "Oʻzbekiston · Fargʻona", ru: "Узбекистан · Фергана" }, "uz_new")).toBe(
      "Özbekiston · Farğona",
    );
    expect(placeLabel("quva", "uz_new")).toBe("Quva tumani, Farğona viloyati");
    expect(placeLabel("fargona-sh", "uz_new")).toBe("Farğona şahri, Farğona viloyati");
    expect(placeLabel("qoraqalpogiston", "uz_new")).toBe("Qoraqalpoğiston Respublikasi");
    expect(placeLabel("samarqand", "uz_new")).toBe("Samarqand viloyati");
  });
});

describe("domain: phone number is required on the website", () => {
  it("accepts common spellings of an Uzbek number", async () => {
    const { normalizeUzPhone } = await import("@/lib/domain");
    expect(normalizeUzPhone("+998 90 123 45 67")).toBe("+998901234567");
    expect(normalizeUzPhone("90 123-45-67")).toBe("+998901234567");
    expect(normalizeUzPhone("998(88)8388978")).toBe("+998888388978");
  });
  it("rejects empty, short or foreign numbers", async () => {
    const { normalizeUzPhone } = await import("@/lib/domain");
    expect(normalizeUzPhone("")).toBeNull();
    expect(normalizeUzPhone("12345")).toBeNull();
    expect(normalizeUzPhone("@samir")).toBeNull();
    expect(normalizeUzPhone("+7 912 345 67 89")).toBeNull();
  });
});
