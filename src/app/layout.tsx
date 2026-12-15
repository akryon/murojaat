import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLang, getTheme } from "@/lib/lang";

export const metadata: Metadata = {
  title: "Murojaat — muammolar ochiq va nazoratda",
  description:
    "Fuqarolar murojaatlari uchun platforma: SI masʼul idorani aniqlaydi, bir xil shikoyatlarni birlashtiradi va muddatni nazorat qiladi.",
  icons: { icon: "/icon.svg" },
};

export const maxDuration = 60;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f4f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f14" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  return (
    <html lang={lang === "ru" ? "ru" : "uz"} className={theme === "dark" ? "dark" : ""}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
