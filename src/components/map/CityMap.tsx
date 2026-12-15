"use client";

import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { TONE_HEX, tone, type Tone } from "@/lib/status";
import { SupportButton } from "@/components/SupportButton";

export type MapIssue = {
  id: number;
  lat: number;
  lng: number;
  status: string;
  priority: string;
  title: string;
  category: string;
  district: string;
  report_count: number;
  supporters?: number;
  due_at: string;
};

export type FlyTarget = {
  lat: number;
  lng: number;
  zoom?: number;
};

export type PopupLabels = {
  reports: string;
  status: Record<string, string>;
  district: Record<string, string>;
  open?: string;
  me_too?: string;
  me_too_done?: string;
};

// Whole Uzbekistan: the service works for every region.
const REGION: [number, number] = [41.4, 64.6];
const COUNTRY_ZOOM = 6;

const TONE_RANK: Record<Tone, number> = {
  overdue: 3,
  open: 2,
  resolved: 1,
  closed: 0,
};

function pulseIcon(color: string, size: number) {
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="pin-pulse" style="position:relative;display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:${color};border:2px solid #ffffff;box-shadow:0 1px 4px rgba(15,23,42,.35)"></span>`,
  });
}

function clusterIcon(count: number, color: string) {
  const size = count >= 20 ? 40 : count >= 8 ? 35 : 30;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,.28);display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:${count >= 100 ? 11 : 12}px;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer;">${count}</div>`,
  });
}

const pickIcon = L.divIcon({
  className: "",
  iconSize: [30, 40],
  iconAnchor: [15, 38],
  html: `<svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 39s13-12.6 13-23A13 13 0 0 0 2 16c0 10.4 13 23 13 23Z" fill="#0f766e" stroke="#ffffff" stroke-width="2"/><circle cx="15" cy="16" r="5" fill="#ffffff"/></svg>`,
});

function radius(n: number) {
  return Math.min(15, 5.5 + Math.sqrt(n) * 2);
}

function ClickToPick({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FlyTo({ to }: { to: FlyTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (to) {
      const targetZoom = to.zoom ?? Math.max(map.getZoom(), 15);
      map.flyTo([to.lat, to.lng], targetZoom, { duration: 0.6 });
    }
  }, [to, map]);
  return null;
}

// Overview maps open on the area where complaints actually are; with none, on the whole country.
function FitToIssues({ issues }: { issues: MapIssue[] }) {
  const map = useMap();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done || issues.length === 0) return;
    const bounds = L.latLngBounds(issues.map((i) => [i.lat, i.lng] as [number, number]));
    map.fitBounds(bounds.pad(0.2), { maxZoom: 12, animate: false });
    setDone(true);
  }, [issues, map, done]);
  return null;
}

type ClusterEntry =
  | { kind: "single"; issue: MapIssue; tone: Tone }
  | { kind: "cluster"; key: string; lat: number; lng: number; count: number; worstTone: Tone };

function ClusteredIssues({
  issues,
  initialZoom,
  allowCluster,
  onPick,
  popupLabels,
  linkPrefix,
}: {
  issues: MapIssue[];
  initialZoom: number;
  allowCluster: boolean;
  onPick?: (lat: number, lng: number) => void;
  popupLabels?: PopupLabels;
  linkPrefix?: string;
}) {
  const map = useMap();
  const [currentZoom, setCurrentZoom] = useState(initialZoom);

  useMapEvents({
    zoomend() {
      setCurrentZoom(map.getZoom());
    },
  });

  const overdueIcon = useMemo(() => pulseIcon(TONE_HEX.overdue, 12), []);

  const entries = useMemo<ClusterEntry[]>(() => {
    if (!allowCluster || currentZoom >= 13 || issues.length <= 1) {
      return issues.map((issue) => ({ kind: "single", issue, tone: tone(issue.status, issue.due_at) }));
    }

    const cellSize = 0.14 * Math.pow(2, 9 - currentZoom);
    const buckets = new Map<string, { items: MapIssue[]; tones: Tone[] }>();

    for (const issue of issues) {
      const r = Math.floor(issue.lat / cellSize);
      const c = Math.floor(issue.lng / cellSize);
      const key = `${r}:${c}`;
      const b = buckets.get(key);
      const tn = tone(issue.status, issue.due_at);
      if (b) {
        b.items.push(issue);
        b.tones.push(tn);
      } else {
        buckets.set(key, { items: [issue], tones: [tn] });
      }
    }

    const result: ClusterEntry[] = [];
    for (const [key, { items, tones }] of buckets) {
      if (items.length === 1) {
        result.push({ kind: "single", issue: items[0], tone: tones[0] });
      } else {
        let sumLat = 0;
        let sumLng = 0;
        let worst: Tone = "closed";
        for (let idx = 0; idx < items.length; idx++) {
          sumLat += items[idx].lat;
          sumLng += items[idx].lng;
          if (TONE_RANK[tones[idx]] > TONE_RANK[worst]) worst = tones[idx];
        }
        result.push({
          kind: "cluster",
          key,
          lat: sumLat / items.length,
          lng: sumLng / items.length,
          count: items.length,
          worstTone: worst,
        });
      }
    }
    return result;
  }, [issues, currentZoom, allowCluster]);

  return (
    <>
      {entries.map((entry) => {
        if (entry.kind === "cluster") {
          const icon = clusterIcon(entry.count, TONE_HEX[entry.worstTone]);
          return (
            <Marker
              key={`c-${entry.key}-${entry.count}-${entry.worstTone}`}
              position={[entry.lat, entry.lng]}
              icon={icon}
              eventHandlers={{
                click() {
                  map.flyTo([entry.lat, entry.lng], Math.min(16, currentZoom + 2), { duration: 0.55 });
                },
              }}
            />
          );
        }

        const i = entry.issue;
        const tn = entry.tone;
        const totalVotes = i.report_count + (i.supporters ?? 0);
        const popup = popupLabels && (
          <Popup>
            <div className="min-w-[180px] max-w-[240px]">
              <div className="font-semibold leading-snug text-ink">{i.title}</div>
              <div className="mt-1 text-[12px] text-muted">
                {popupLabels.district[i.district] ?? i.district} ·{" "}
                <span className="font-mono tnum">{totalVotes}</span> {popupLabels.reports}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: TONE_HEX[tn] }}>
                <span className="h-2 w-2 rounded-full" style={{ background: TONE_HEX[tn] }} />
                {popupLabels.status[i.status] ?? i.status}
              </div>
              {!linkPrefix && popupLabels.me_too && ["new", "assigned", "in_progress"].includes(i.status) && (
                <SupportButton
                  id={i.id}
                  count={totalVotes}
                  labels={{ cta: popupLabels.me_too, done: popupLabels.me_too_done ?? "✓" }}
                />
              )}
              {linkPrefix && (
                <a
                  href={`${linkPrefix}${i.id}`}
                  className="mt-2.5 block rounded-lg bg-accent-soft px-3 py-1.5 text-center text-[12.5px] font-semibold text-accent hover:brightness-95"
                >
                  {popupLabels.open ?? "→"}
                </a>
              )}
            </div>
          </Popup>
        );

        if (tn === "overdue" && !onPick) {
          return (
            <Marker key={i.id} position={[i.lat, i.lng]} icon={overdueIcon}>
              {popup}
            </Marker>
          );
        }

        return (
          <CircleMarker
            key={i.id}
            center={[i.lat, i.lng]}
            radius={radius(totalVotes)}
            pathOptions={{
              color: "#ffffff",
              weight: 1.5,
              fillColor: TONE_HEX[tn],
              fillOpacity: onPick ? 0.45 : tn === "resolved" ? 0.72 : 0.9,
            }}
          >
            {popup}
          </CircleMarker>
        );
      })}
    </>
  );
}

export default function CityMap({
  issues = [],
  interactive = true,
  zoom = COUNTRY_ZOOM,
  fit = false,
  pick,
  onPick,
  flyTo = null,
  popupLabels,
  className = "h-full w-full",
  center = REGION,
  linkPrefix,
}: {
  issues?: MapIssue[];
  interactive?: boolean;
  zoom?: number;
  /** Zoom to the complaints shown instead of a fixed view. */
  fit?: boolean;
  pick?: [number, number] | null;
  onPick?: (lat: number, lng: number) => void;
  flyTo?: FlyTarget | null;
  popupLabels?: PopupLabels;
  linkPrefix?: string;
  className?: string;
  center?: [number, number];
}) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className={className}
      scrollWheelZoom={interactive}
      dragging={interactive}
      zoomControl={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      attributionControl
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      {onPick && <ClickToPick onPick={onPick} />}
      <FlyTo to={flyTo} />
      {fit && <FitToIssues issues={issues} />}
      <ClusteredIssues
        issues={issues}
        initialZoom={zoom}
        allowCluster={interactive && !onPick}
        onPick={onPick}
        popupLabels={popupLabels}
        linkPrefix={linkPrefix}
      />
      {pick && <Marker position={pick} icon={pickIcon} />}
    </MapContainer>
  );
}
