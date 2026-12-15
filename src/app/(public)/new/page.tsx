import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { ReportForm } from "@/components/ReportForm";

export const metadata = { title: "Yangi murojaat — Murojaat" };

export default async function NewReport() {
  const lang = await getLang();
  const tt = t(lang);
  const keys = [
    "f_text",
    "f_text_ph",
    "f_text_hint",
    "f_place",
    "f_place_hint",
    "f_region",
    "f_detected_place",
    "f_locate",
    "f_address",
    "f_address_ph",
    "f_photo",
    "f_photo_add",
    "f_photo_remove",
    "f_contact",
    "f_contact_hint",
    "f_oneid",
    "f_optional",
    "f_send",
    "f_sending",
    "f_err_text",
    "f_err_place",
    "f_err_rate",
    "f_err_contact",
    "f_err_server",
    "f_err_geo",
  ] as const;
  const L = Object.fromEntries(keys.map((k) => [k, tt(k)])) as Record<(typeof keys)[number], string>;
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:py-10">
      <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink sm:text-[32px]">{tt("submit_title")}</h1>
      <p className="mt-2 max-w-[60ch] text-[15px] text-ink-2">{tt("submit_lead")}</p>
      <ReportForm lang={lang} L={L} />
    </div>
  );
}
