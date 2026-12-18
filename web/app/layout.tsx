import type { Metadata } from "next";
import localFont from "next/font/local";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getMeta } from "@/lib/data";
import { formatSumberPublik, isSampleDataset } from "@/lib/format";
import "./globals.css";

const inter = localFont({
  src: "./fonts/Inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const sourceSerif = localFont({
  src: [
    {
      path: "./fonts/SourceSerif4-latin.woff2",
      weight: "200 700",
      style: "normal",
    },
    {
      path: "./fonts/SourceSerif4-latin-italic.woff2",
      weight: "200 700",
      style: "italic",
    },
  ],
  variable: "--font-source-serif",
  display: "swap",
});

const ibmPlexMono = localFont({
  src: "./fonts/IBMPlexMono-600-latin.woff2",
  variable: "--font-ibm-plex-mono",
  weight: "600",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Radar Pola Pengadaan",
    template: "%s | Radar Pola Pengadaan",
  },
  description:
    "Peta pola pengadaan pemerintah yang bisa dibaca warga, menampilkan pola yang perlu dicek beserta kemungkinan penjelasan lain, bukan tuduhan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const meta = getMeta();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);
  const sumberPublik = formatSumberPublik(meta.sumber);

  return (
    <html
      lang="id"
      className={`${inter.variable} ${sourceSerif.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col overflow-x-clip bg-cloud font-sans text-obsidian">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:bg-pure-black focus:px-5 focus:py-3 focus:text-[14px] focus:font-medium focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <SiteHeader
          versiData={meta.versi_data}
          cakupan={meta.cakupan}
          isSample={isSample}
        />
        <div id="konten-utama" className="flex-1">
          {children}
        </div>
        <SiteFooter
          sumber={sumberPublik}
          versiMetodologi={meta.versi_metodologi}
        />
        <ScrollToTopButton />
      </body>
    </html>
  );
}
