import { cookies } from "next/headers";
import { parseLang, type Lang } from "./domain";

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get("lang")?.value;
  return parseLang(c);
}

export async function getTheme(): Promise<"light" | "dark"> {
  const c = (await cookies()).get("theme")?.value;
  return c === "dark" ? "dark" : "light";
}
