import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/context";

export const metadata: Metadata = {
  title: "Sistem Manajemen Pelatihan & Pemantauan Tenaga Kerja Agent",
  description: "Aplikasi enterprise internal untuk mengelola siklus pelatihan agent, headcount tim, dan presensi tenaga kerja.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-white text-[#25232A] antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
