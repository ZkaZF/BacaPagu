import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getMeta } from "@/lib/data";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Radar Pola Pengadaan",
  description:
    "Peta pola pengadaan pemerintah yang bisa dibaca warga — menampilkan pola yang perlu dicek beserta kemungkinan penjelasan lain, bukan tuduhan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const meta = getMeta();

  return (
    <html lang="id" className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col overflow-x-hidden bg-obsidian-shell font-sans text-pure-white">
        <SiteHeader versiData={meta.versi_data} cakupan={meta.cakupan} />
        <div className="flex-1">{children}</div>
        <SiteFooter
          sumber={meta.sumber}
          versiMetodologi={meta.versi_metodologi}
        />
      </body>
    </html>
  );
}
