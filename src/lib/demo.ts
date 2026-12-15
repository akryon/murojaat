// Demo data is off by default: the site shows only real complaints.
// Set SEED_DEMO=true to load the generated demo set into an empty database again.
export function isDemoSeedEnabled(): boolean {
  return process.env.SEED_DEMO === "true";
}

export const DEMO_PURGED_NOTE =
  "Демо-обращения удалены; проблема оставлена по реальным обращениям — проверьте категорию";
