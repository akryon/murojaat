import { haversineMeters, OPEN_STATUSES, type Category } from "./domain";
import type { Issue } from "./queries";

export type RecurringHotspot = {
  id: string;
  category: Category;
  district: string;
  lat: number;
  lng: number;
  issueIds: number[];
  occurrences: number;
  totalReports: number;
  latestTitleUz: string;
  latestTitleRu: string;
  lastSeenAt: Date;
};

export type AnomalyAlert = {
  id: string;
  category: Category;
  district: string;
  kind: "burst_24h" | "urgent_cluster";
  openCount: number;
  reportWeight: number;
  issueIds: number[];
};

export type DispatchStop = {
  order: number;
  issueId: number;
  titleUz: string;
  titleRu: string;
  category: Category;
  district: string;
  priority: string;
  lat: number;
  lng: number;
  legKm: number;
};

export type DispatchRoute = {
  stops: DispatchStop[];
  totalKm: number;
  naiveKm: number;
  savedPct: number;
  googleMapsUrl: string | null;
};

/**
 * Spatial-temporal clustering: flags locations (<= 150m, same category)
 * where multiple separate issues recurred within 180 days ("eternal pothole" / contractor defect).
 */
export function detectRecurringHotspots(issues: Issue[], nowMs = Date.now()): RecurringHotspot[] {
  const cutoff = nowMs - 180 * 24 * 3_600_000;
  const recent = issues.filter((i) => i.created_at.getTime() >= cutoff && i.status !== "rejected");
  const visited = new Set<number>();
  const hotspots: RecurringHotspot[] = [];

  for (let a = 0; a < recent.length; a++) {
    const seed = recent[a];
    if (visited.has(seed.id)) continue;
    const cluster: Issue[] = [seed];
    visited.add(seed.id);

    for (let b = a + 1; b < recent.length; b++) {
      const cand = recent[b];
      if (visited.has(cand.id)) continue;
      if (cand.category !== seed.category) continue;
      if (haversineMeters(seed.lat, seed.lng, cand.lat, cand.lng) <= 150) {
        cluster.push(cand);
        visited.add(cand.id);
      }
    }

    if (cluster.length >= 2) {
      cluster.sort((x, y) => y.created_at.getTime() - x.created_at.getTime());
      const lat = cluster.reduce((s, x) => s + x.lat, 0) / cluster.length;
      const lng = cluster.reduce((s, x) => s + x.lng, 0) / cluster.length;
      const latest = cluster[0];
      hotspots.push({
        id: `${seed.category}:${seed.district}:${latest.id}`,
        category: seed.category as Category,
        district: seed.district,
        lat,
        lng,
        issueIds: cluster.map((x) => x.id),
        occurrences: cluster.length,
        totalReports: cluster.reduce((s, x) => s + x.report_count + x.supporters, 0),
        latestTitleUz: latest.title_uz,
        latestTitleRu: latest.title_ru,
        lastSeenAt: latest.created_at,
      });
    }
  }

  return hotspots.sort((x, y) => y.occurrences - x.occurrences || y.totalReports - x.totalReports).slice(0, 8);
}

/**
 * Predictive early anomaly radar: detects bursts of 3+ open issues of the same
 * category in one district within 24h, or 2+ urgent open issues in one district.
 */
export function detectAnomalies(issues: Issue[], nowMs = Date.now()): AnomalyAlert[] {
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const dayAgo = nowMs - 24 * 3_600_000;
  const alerts: AnomalyAlert[] = [];

  const byKey = new Map<string, Issue[]>();
  for (const issue of open) {
    const k = `${issue.district}::${issue.category}`;
    const list = byKey.get(k) ?? [];
    list.push(issue);
    byKey.set(k, list);
  }

  for (const [key, list] of byKey.entries()) {
    const [district, category] = key.split("::") as [string, Category];
    const last24 = list.filter((x) => x.created_at.getTime() >= dayAgo);
    const urgent = list.filter((x) => x.priority === "urgent");

    if (last24.length >= 3) {
      alerts.push({
        id: `burst:${key}`,
        category,
        district,
        kind: "burst_24h",
        openCount: last24.length,
        reportWeight: last24.reduce((s, x) => s + x.report_count + x.supporters, 0),
        issueIds: last24.map((x) => x.id),
      });
    } else if (urgent.length >= 2) {
      alerts.push({
        id: `urgent:${key}`,
        category,
        district,
        kind: "urgent_cluster",
        openCount: urgent.length,
        reportWeight: urgent.reduce((s, x) => s + x.report_count + x.supporters, 0),
        issueIds: urgent.map((x) => x.id),
      });
    }
  }

  return alerts.sort((a, b) => b.openCount - a.openCount || b.reportWeight - a.reportWeight).slice(0, 6);
}

/**
 * Greedy nearest-neighbor field-service route builder over open issues.
 * Minimizes crew travel distance and returns a ready-to-open Google Maps multi-stop URL.
 */
export function buildDispatchRoute(
  issues: Issue[],
  opts?: { category?: string; district?: string; maxStops?: number },
): DispatchRoute {
  const maxStops = Math.max(2, Math.min(opts?.maxStops ?? 8, 10));
  const pool = issues
    .filter((i) => OPEN_STATUSES.includes(i.status))
    .filter((i) => (!opts?.category ? true : i.category === opts.category))
    .filter((i) => (!opts?.district ? true : i.district === opts.district))
    .sort((a, b) => {
      const pRank = { urgent: 0, high: 1, normal: 2 };
      return pRank[a.priority] - pRank[b.priority] || a.due_at.getTime() - b.due_at.getTime();
    })
    .slice(0, maxStops);

  if (pool.length === 0) {
    return { stops: [], totalKm: 0, naiveKm: 0, savedPct: 0, googleMapsUrl: null };
  }

  // Naive FIFO distance
  let naiveMeters = 0;
  for (let i = 1; i < pool.length; i++) {
    naiveMeters += haversineMeters(pool[i - 1].lat, pool[i - 1].lng, pool[i].lat, pool[i].lng);
  }

  // Greedy nearest-neighbor starting from highest-priority issue
  const remaining = [...pool];
  const ordered: Array<{ issue: Issue; legMeters: number }> = [];
  const first = remaining.shift()!;
  ordered.push({ issue: first, legMeters: 0 });

  while (remaining.length > 0) {
    const prev = ordered[ordered.length - 1].issue;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineMeters(prev.lat, prev.lng, remaining[i].lat, remaining[i].lng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [next] = remaining.splice(bestIdx, 1);
    ordered.push({ issue: next, legMeters: bestDist });
  }

  const totalMeters = ordered.reduce((s, x) => s + x.legMeters, 0);
  const totalKm = Math.round((totalMeters / 1000) * 10) / 10;
  const naiveKm = Math.round((naiveMeters / 1000) * 10) / 10;
  const savedPct = naiveMeters > 100 ? Math.max(0, Math.round(((naiveMeters - totalMeters) / naiveMeters) * 100)) : 0;

  const coords = ordered.map((x) => `${x.issue.lat.toFixed(5)},${x.issue.lng.toFixed(5)}`);
  let googleMapsUrl: string | null = null;
  if (coords.length === 1) {
    googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords[0])}`;
  } else {
    const origin = coords[0];
    const destination = coords[coords.length - 1];
    const waypoints = coords.slice(1, -1).join("|");
    const params = new URLSearchParams({
      api: "1",
      origin,
      destination,
      travelmode: "driving",
    });
    if (waypoints) params.set("waypoints", waypoints);
    googleMapsUrl = `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  return {
    stops: ordered.map((x, idx) => ({
      order: idx + 1,
      issueId: x.issue.id,
      titleUz: x.issue.title_uz,
      titleRu: x.issue.title_ru,
      category: x.issue.category as Category,
      district: x.issue.district,
      priority: x.issue.priority,
      lat: x.issue.lat,
      lng: x.issue.lng,
      legKm: Math.round((x.legMeters / 1000) * 10) / 10,
    })),
    totalKm,
    naiveKm,
    savedPct,
    googleMapsUrl,
  };
}
