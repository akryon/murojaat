"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, LocateFixed, MapPin, X, Loader2 } from "lucide-react";
import { CityMap, type FlyTarget } from "@/components/map";
import { compressImage as compress } from "@/lib/compress";
import { REGION_SELECTORS, nearestDistrict, normalizeUzPhone, pickLang, placeLabel, type Lang } from "@/lib/domain";

type Labels = Record<
  | "f_text"
  | "f_text_ph"
  | "f_text_hint"
  | "f_place"
  | "f_place_hint"
  | "f_region"
  | "f_detected_place"
  | "f_locate"
  | "f_address"
  | "f_address_ph"
  | "f_photo"
  | "f_photo_add"
  | "f_photo_remove"
  | "f_contact"
  | "f_contact_hint"
  | "f_oneid"
  | "f_optional"
  | "f_send"
  | "f_sending"
  | "f_err_text"
  | "f_err_place"
  | "f_err_rate"
  | "f_err_contact"
  | "f_err_server"
  | "f_err_geo",
  string
>;

export function ReportForm({ lang, L }: { lang: Lang; L: Labels }) {
  const [text, setText] = useState("");
  const [regionId, setRegionId] = useState<string>("");
  const [pick, setPick] = useState<[number, number] | null>(null);
  const [fly, setFly] = useState<FlyTarget | null>(null);
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [verifiedOneId, setVerifiedOneId] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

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

  function selectRegion(id: string) {
    setRegionId(id);
    const r = REGION_SELECTORS.find((item) => item.id === id);
    if (r) {
      setFly({ lat: r.lat, lng: r.lng, zoom: r.zoom ?? 12 });
    }
  }

  function locate() {
    if (!navigator.geolocation) return setError(L.f_err_geo);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const lat = p.coords.latitude;
        const lng = p.coords.longitude;
        setPick([lat, lng]);
        setFly({ lat, lng, zoom: 15 });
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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (text.trim().length < 15) return setError(L.f_err_text);
    if (!pick) return setError(L.f_err_place);
    if (!normalizeUzPhone(contact)) return setError(L.f_err_contact);
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lat: pick[0], lng: pick[1], address, contact, photo, lang, verifiedOneId }),
      });

      if (res.status === 429) {
        setSubmitting(false);
        setError(L.f_err_rate);
        return;
      }

      const r = (await res.json()) as { ok: boolean; code?: string; error?: string };
      if (r?.ok && r.code) {
        try {
          localStorage.removeItem("mj-draft");
        } catch {}
        window.location.assign(`/track/${r.code}?new=1`);
        return;
      }

      setSubmitting(false);
      setError(
        r?.error === "text"
          ? L.f_err_text
          : r?.error === "place"
            ? L.f_err_place
            : r?.error === "rate_limit"
              ? L.f_err_rate
              : r?.error === "contact"
                ? L.f_err_contact
                : L.f_err_server,
      );
    } catch {
      setSubmitting(false);
      setError(L.f_err_server);
    }
  }

  const detectedPlace = pick ? placeLabel(nearestDistrict(pick[0], pick[1]), lang) : null;

  const label = "block text-[14px] font-semibold text-ink";
  const input =
    "mt-1.5 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[14.5px] text-ink placeholder:text-muted/75 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15";

  return (
    <form onSubmit={submit} className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" noValidate>
      <div className="space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="text" className={label}>
              {L.f_text}
            </label>
            <span className={`font-mono text-[12px] tnum ${text.length > 1900 ? "text-amber" : "text-muted"}`}>
              {text.length} / 2000
            </span>
          </div>
          <textarea
            id="text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={L.f_text_ph}
            maxLength={2000}
            className={`${input} resize-y leading-relaxed`}
          />
          <p className="mt-1.5 text-[12.5px] text-muted">{L.f_text_hint}</p>
        </div>

        <div>
          <label htmlFor="address" className={label}>
            {L.f_address} <span className="font-normal text-muted">({L.f_optional})</span>
          </label>
          <input
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={L.f_address_ph}
            maxLength={200}
            className={input}
          />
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
            <div className="mt-2 flex items-center gap-4 rounded-xl border border-line bg-surface-2 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="h-20 w-28 rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:border-crimson hover:text-crimson"
              >
                <X className="h-4 w-4" /> {L.f_photo_remove}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface-2 py-4 text-[13.5px] font-medium text-ink-2 transition-colors hover:border-accent hover:text-accent"
            >
              <Camera className="h-4.5 w-4.5" /> {L.f_photo_add}
            </button>
          )}
        </div>

        <div>
          <label htmlFor="contact" className={label}>
            {L.f_contact} <span className="text-crimson">*</span>
          </label>
          <input
            id="contact"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="+998 __ ___ __ __"
            maxLength={20}
            aria-invalid={error === L.f_err_contact}
            className={`${input} ${error === L.f_err_contact ? "border-crimson" : ""}`}
          />
          <p className="mt-1.5 text-[12.5px] text-muted">{L.f_contact_hint}</p>
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[13px] text-ink-2">
            <input
              type="checkbox"
              checked={verifiedOneId}
              onChange={(e) => setVerifiedOneId(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-accent"
            />
            <span>{L.f_oneid}</span>
          </label>
        </div>
      </div>

      <div className="flex flex-col rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className={label}>{L.f_place}</span>
            <p className="mt-0.5 text-[12.5px] text-muted">{L.f_place_hint}</p>
          </div>
          <button
            type="button"
            onClick={locate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            {L.f_locate}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor="region-select" className="text-[13px] font-medium text-ink-2">
            {L.f_region}
          </label>
          <select
            id="region-select"
            value={regionId}
            onChange={(e) => selectRegion(e.target.value)}
            className="min-w-[200px] flex-1 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-[13.5px] text-ink focus:border-accent focus:outline-none sm:flex-none"
          >
            <option value="" disabled>
              —
            </option>
            {REGION_SELECTORS.map((r) => (
              <option key={r.id} value={r.id}>
                {pickLang(r.name, lang)}
              </option>
            ))}
          </select>
        </div>

        <div
          className={`mt-3 h-[340px] overflow-hidden rounded-xl border lg:h-auto lg:min-h-[380px] lg:flex-1 ${
            error === L.f_err_place ? "border-crimson" : "border-line"
          }`}
        >
          <CityMap pick={pick} flyTo={fly} onPick={(lat, lng) => setPick([lat, lng])} />
        </div>

        {pick && detectedPlace && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/25 bg-accent-soft px-3 py-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-accent">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {detectedPlace}
            </span>
            <span className="font-mono text-[12px] text-muted tnum">
              {pick[0].toFixed(5)}, {pick[1].toFixed(5)}
            </span>
          </div>
        )}

        <div className="mt-5">
          {error && (
            <p role="alert" className="mb-3 rounded-lg border border-crimson/25 bg-crimson-soft px-3.5 py-2.5 text-[13.5px] font-medium text-crimson">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-75"
          >
            {submitting && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            {submitting ? L.f_sending : L.f_send}
          </button>
        </div>
      </div>
    </form>
  );
}
