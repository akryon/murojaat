import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BarChart3, Building2, Camera, Construction, Droplets, Flame, Lamp, Landmark, ListOrdered, Map, ShieldAlert, Sparkles, Thermometer, Trash2, Users, Zap } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { isAdmin } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { ta } from "@/lib/i18n-admin";
import { enterAs } from "../actions";
import { CATEGORIES, CATEGORY_IDS, type Category } from "@/lib/domain";

const ICONS: Record<Category, typeof Zap> = {
  electricity: Zap,
  water: Droplets,
  heating: Thermometer,
  gas: Flame,
  roads: Construction,
  waste: Trash2,
  lighting: Lamp,
  housing: Building2,
  other: Users,
};

export const metadata = { title: "Kirish — Murojaat" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  const lang = await getLang();
  const t = ta(lang);
  const features = [
    { icon: ListOrdered, t: t("f1_t"), d: t("f1_d") },
    { icon: Map, t: t("f2_t"), d: t("f2_d") },
    { icon: Sparkles, t: t("f3_t"), d: t("f3_d") },
    { icon: ShieldAlert, t: t("f4_t"), d: t("f4_d") },
    { icon: Camera, t: t("f5_t"), d: t("f5_d") },
    { icon: BarChart3, t: t("f6_t"), d: t("f6_d") },
  ];
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative overflow-hidden bg-ink px-6 py-10 text-white sm:px-12 lg:py-14">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cobalt/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-tile/25 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em]">murojaat</span>
          </Link>
          <div className="lg:hidden"><LangSwitch lang={lang} /></div>
        </div>
        <div className="relative mt-14 max-w-xl">
          <h1 className="font-display text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[38px]">{t("entry_title")}</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-white/75">{t("entry_lead")}</p>
        </div>
        <ul className="relative mt-10 grid max-w-2xl gap-x-6 gap-y-6 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f.t} className="flex gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#7fe0e7]">
                <f.icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[15px] font-semibold">{f.t}</div>
                <div className="mt-0.5 text-[13.5px] leading-snug text-white/65">{f.d}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col bg-paper px-6 py-10 sm:px-12 lg:py-14">
        <div className="hidden justify-end lg:flex"><LangSwitch lang={lang} /></div>
        <div className="my-auto w-full max-w-xl self-center py-10">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{t("role_title")}</h2>
          <p className="mt-2 text-[15px] text-ink-2">{t("role_lead")}</p>
          <form action={enterAs.bind(null, "hokimiyat")} className="mt-8">
            <button className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-5 text-left transition-colors hover:border-cobalt hover:bg-cobalt-soft/50">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-white group-hover:bg-cobalt">
                <Landmark className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold text-ink">{t("role_hok_t")}</span>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-2">{t("role_hok_d")}</span>
              </span>
              <span className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold text-white group-hover:bg-cobalt">{t("enter")}</span>
            </button>
          </form>

          <h3 className="mt-8 text-[15px] font-semibold text-ink">{t("role_services")}</h3>
          <p className="mt-1 text-[13.5px] leading-snug text-ink-2">{t("role_services_d")}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {CATEGORY_IDS.map((c) => {
              const Icon = ICONS[c];
              return (
                <form key={c} action={enterAs.bind(null, `agency:${c}`)}>
                  <button className="group flex h-full w-full items-center gap-3 rounded-xl border border-line bg-card p-3 text-left transition-colors hover:border-cobalt hover:bg-cobalt-soft/50">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cobalt-soft text-cobalt group-hover:bg-cobalt group-hover:text-white">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold leading-tight text-ink">{CATEGORIES[c].name[lang]}</span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-muted">{CATEGORIES[c].agency[lang]}</span>
                    </span>
                  </button>
                </form>
              );
            })}
          </div>
          <Link href="/" className="mt-8 inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> {t("back_site")}
          </Link>
        </div>
      </section>
    </div>
  );
}
