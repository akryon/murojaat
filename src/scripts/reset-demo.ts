import { getStorageStatus } from "../lib/db";
import { resetDemoData } from "../lib/queries";

async function main() {
  const counts = await resetDemoData();
  const status = getStorageStatus();
  console.log(
    `[seed:reset] Demo dataset regenerated (${status.mode}): ${counts.issues} issues, ${counts.reports} reports, ${counts.events} events, ${counts.outbox} outbox entries.`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[seed:reset] Failed:", err);
  process.exit(1);
});
