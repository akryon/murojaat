"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Camera, LocateFixed, X, Loader2 } from "lucide-react";
import { CityMap } from "@/components/map";
import { compressImage as compress } from "@/lib/compress";
import { AiOverlay } from "@/components/AiOverlay";
import { REGIONS } from "@/lib/domain";

type Labels = Record<
  | "f_region" | "f_region_fergana" | "f_text" | "f_text_ph" | "f_text_hint" | "f_place" | "f_place_hint" | "f_locate" | "f_address" | "f_address_ph"
  | "f_photo" | "f_photo_add" | "f_photo_remove" | "f_contact" | "f_contact_hint" | "f_optional" | "f_send"
  | "f_sending" | "f_err_text" | "f_err_place" | "f_err_server" | "f_err_geo"
  | "ai_title" | "ai_s1" | "ai_s2" | "ai_s3" | "ai_s4",
  string
>;

export function ReportForm({ lang, L }: { lang: "uz" | "ru"; L: Labels }) {
  const [text, setText] = useState("");
  const [pick, setPick] = useState<[number, number] | null>(null);
  const [fly, setFly] = useState<[number, number] | null>(null);
  const [flyZoom, setFlyZoom] = useState<number | undefined>(undefined);
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [pending, start] = useTransition();
  const [analysing, setAnalysing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Keep a draft so nothing is lost if the page has to be reloaded.
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem("mj-draft") || "{}");
      if (d.text) setText(d.text);
      if (d.address) setAddress(d.address);
      if (d.contact) setContact(d.contact);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("mj-draft", JSON.stringify({ text, address, contact }));
    } catch {}
  }, [text, address, contact]);

  function locate() {
    if (!navigator.geolocation) return setError(L.f_err_geo);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const ll: [number, number] = [p.coords.latitude, p.coords.longitude];
        setPick(ll);
        setFlyZoom(undefined);
        setFly(ll);
        setLocating(false);
        setError(null);
      },
      () => {
        setLocating(false);
        setError(L.f_err_geo);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 15) return setError(L.f_err_text);
    if (!pick) return setError(L.f_err_place);
    setError(null);
    setAnalysing(true);
    start(async () => {
      try {
        // Let the steps play for at least ~2.4s so the analysis is readable.
        const send = async () => {
          const res = await fetch("/api/reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, lat: pick[0], lng: pick[1], address, contact, photo, lang }),
          });
          return (await res.json()) as { ok: boolean; code?: string; error?: string };
        };
        const [r] = await Promise.all([send(), new Promise((res) => setTimeout(res, 2400))]);
        if (r?.ok) {
          try {
            localStorage.removeItem("mj-draft");
          } catch {}
          // Full navigation: works even if the site was redeployed meanwhile.
          window.location.assign(`/track/${r.code}?new=1`);
        }
        else {
          setAnalysing(false);
          setError(r?.error === "text" ? L.f_err_text : r?.error === "place" ? L.f_err_place : L.f_err_server);
        }
      } catch {
        // Network drop or the site was updated while this page was open.
        setAnalysing(false);
        setError(L.f_err_server);
      }
    });
  }

  const label = "block text-[15px] font-semibold text-ink";
  const input =
    "mt-2 w-full rounded-xl border border-line bg-card px-4 py-3 text-[15px] text-ink placeholder:text-[#9aa6b8] focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10";

  return (
    <>
    {analysing && <AiOverlay title={L.ai_title} steps={[L.ai_s1, L.ai_s2, L.ai_s3, L.ai_s4]} />}
    <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" noValidate>
      <div className="space-y-6">
        <div>
          <label htmlFor="text" className={label}>{L.f_text}</label>
          <textarea
            id="text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={L.f_text_ph}
            maxLength={2000}
            className={`${input} resize-y leading-relaxed`}
          />
          <p className="mt-1.5 text-[13px] text-muted">{L.f_text_hint}</p>
        </div>

        <div>
          <label htmlFor="address" className={label}>
            {L.f_address} <span className="font-normal text-muted">({L.f_optional})</span>
          </label>
          <input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={L.f_address_ph} className={input} />
        </div>

        <div>
          <span className={label}>
            {L.f_photo} <span className="font-normal text-muted">({L.f_optional})</span>
          </span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setPhoto(await compress(f));
              } catch {
                setError(L.f_err_server);
              }
            }}
          />
          {photo ? (
            <div className="mt-2 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="h-24 w-32 rounded-xl object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-pom">
                <X className="h-4 w-4" /> {L.f_photo_remove}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#c3ccd8] bg-card py-5 text-[14px] font-medium text-ink-2 hover:border-cobalt hover:text-cobalt"
            >
              <Camera className="h-5 w-5" /> {L.f_photo_add}
            </button>
          )}
        </div>

        <div>
          <label htmlFor="contact" className={label}>
            {L.f_contact} <span className="font-normal text-muted">({L.f_optional})</span>
          </label>
          <input id="contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="+998 __ ___ __ __" className={input} />
          <p className="mt-1.5 text-[13px] text-muted">{L.f_contact_hint}</p>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-end justify-between gap-3">
          <div>
            <span className={label}>{L.f_place}</span>
            <p className="mt-1 text-[13px] text-muted">{L.f_place_hint}</p>
          </div>
          <button
            type="button"
            onClick={locate}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[13px] font-medium text-ink hover:border-cobalt hover:text-cobalt"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            {L.f_locate}
          </button>
        </div>
        <select
          aria-label={L.f_region}
          defaultValue="fargona"
          onChange={(e) => {
            const r = REGIONS.find((x) => x.id === e.target.value);
            setFlyZoom(12);
            setFly(r ? [r.lat, r.lng] : [40.386, 71.786]);
          }}
          className="mt-3 w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-[14px] text-ink focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/10"
        >
          <option value="fargona">{L.f_region}: {L.f_region_fergana}</option>
          {REGIONS.map((r) => (
            <option key={r.id} value={r.id}>{L.f_region}: {r.name[lang]}</option>
          ))}
        </select>
        <div
          className={`mt-3 h-[340px] overflow-hidden rounded-2xl border lg:h-auto lg:min-h-[420px] lg:flex-1 ${
            error === L.f_err_place ? "border-pom" : "border-line"
          }`}
        >
          <CityMap zoom={13} center={[40.386, 71.786]} pick={pick} flyTo={fly} flyZoom={flyZoom} onPick={(lat, lng) => setPick([lat, lng])} />
        </div>
        {pick && (
          <p className="mt-2 text-[13px] text-muted tnum">
            {pick[0].toFixed(5)}, {pick[1].toFixed(5)}
          </p>
        )}

        <div className="mt-6">
          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-pom-soft px-4 py-3 text-[14px] text-pom">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cobalt px-6 py-4 text-[16px] font-semibold text-white shadow-[0_6px_20px_-6px_rgb(30_79_216/0.6)] transition-colors hover:bg-cobalt-deep disabled:opacity-80"
          >
            {pending && <Loader2 className="h-5 w-5 animate-spin" />}
            {pending ? L.f_sending : L.f_send}
          </button>
        </div>
      </div>
    </form>
    </>
  );
}
