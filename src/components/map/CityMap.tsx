"use client";

import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { TONE_HEX, tone } from "@/lib/status";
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

const REGION: [number, number] = [40.43, 71.45];

function pulseIcon(color: string, size: number) {
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    html: `<span class="pin-pulse" style="position:relative;display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(20,40,71,.35)"></span>`,
  });
}

const pickIcon = L.divIcon({
  className: "",
  iconSize: [30, 40],
  iconAnchor: [15, 38],
  html: `<svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 39s13-12.6 13-23A13 13 0 0 0 2 16c0 10.4 13 23 13 23Z" fill="#1e4fd8" stroke="#fff" stroke-width="2"/><circle cx="15" cy="16" r="5" fill="#fff"/></svg>`,
});

function radius(n: number) {
  return Math.min(16, 5 + Math.sqrt(n) * 2.2);
}

function ClickToPick({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FlyTo({ to, zoom }: { to: [number, number] | null; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (to) map.flyTo(to, zoom ?? Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [to, zoom, map]);
  return null;
}

export default function CityMap({
  issues = [],
  interactive = true,
  zoom = 12,
  pick,
  onPick,
  flyTo = null,
  flyZoom,
  popupLabels,
  className = "h-full w-full",
  center = REGION,
  linkPrefix,
}: {
  issues?: MapIssue[];
  interactive?: boolean;
  zoom?: number;
  pick?: [number, number] | null;
  onPick?: (lat: number, lng: number) => void;
  flyTo?: [number, number] | null;
  flyZoom?: number;
  popupLabels?: { reports: string; status: Record<string, string>; district: Record<string, string>; open?: string; me_too?: string; me_too_done?: string };
  linkPrefix?: string;
  className?: string;
  center?: [number, number];
}) {
  const icons = useMemo(() => ({ overdue: pulseIcon(TONE_HEX.overdue, 12) }), []);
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
      <FlyTo to={flyTo} zoom={flyZoom} />
      {issues.map((i) => {
        const tn = tone(i.status, i.due_at);
        const popup = popupLabels && (
          <Popup>
            <div className="font-medium text-ink">{i.title}</div>
            <div className="mt-1 text-muted">
              {popupLabels.district[i.district]} · {i.report_count + (i.supporters ?? 0)} {popupLabels.reports}
            </div>
            <div className="mt-1" style={{ color: TONE_HEX[tn] }}>
              {popupLabels.status[i.status]}
            </div>
            {!linkPrefix && popupLabels.me_too && ["new", "assigned", "in_progress"].includes(i.status) && (
              <SupportButton id={i.id} count={i.report_count + (i.supporters ?? 0)} labels={{ cta: popupLabels.me_too, done: popupLabels.me_too_done ?? "✓" }} />
            )}
            {linkPrefix && (
              <a href={`${linkPrefix}${i.id}`} className="mt-2 inline-block font-medium" style={{ color: "#1e4fd8" }}>
                {popupLabels.open ?? "→"}
              </a>
            )}
          </Popup>
        );
        if (tn === "overdue" && !onPick)
          return (
            <Marker key={i.id} position={[i.lat, i.lng]} icon={icons.overdue}>
              {popup}
            </Marker>
          );
        return (
          <CircleMarker
            key={i.id}
            center={[i.lat, i.lng]}
            radius={radius(i.report_count + (i.supporters ?? 0))}
            pathOptions={{
              color: "#fff",
              weight: 1.5,
              fillColor: TONE_HEX[tn],
              fillOpacity: onPick ? 0.45 : tn === "resolved" ? 0.7 : 0.9,
            }}
          >
            {popup}
          </CircleMarker>
        );
      })}
      {pick && <Marker position={pick} icon={pickIcon} />}
    </MapContainer>
  );
}
