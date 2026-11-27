import { cookies } from "next/headers";
import type { Lang } from "./domain";

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get("lang")?.value;
  return c === "ru" ? "ru" : "uz";
}
