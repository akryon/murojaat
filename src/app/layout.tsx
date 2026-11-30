import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = {
  title: "Murojaat — muammolar ochiq va nazoratda",
  description: "Fuqarolar murojaatlari uchun platforma: SI masʼul idorani aniqlaydi, bir xil shikoyatlarni birlashtiradi va muddatni nazorat qiladi.",
  icons: { icon: "/icon.svg" },
};

export const maxDuration = 60;

export const viewport: Viewport = { themeColor: "#1e4fd8" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
