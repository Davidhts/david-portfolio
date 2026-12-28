import { Anton, Bagel_Fat_One, Instrument_Sans, Instrument_Serif, JetBrains_Mono, Unbounded } from "next/font/google";
import "../globals.css";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--f-sans" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif" });
const logoA = Unbounded({ subsets: ["latin"], weight: "900", variable: "--f-logo-a" });
const logoB = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--f-logo-b" });
const logoC = Anton({ subsets: ["latin"], weight: "400", variable: "--f-logo-c" });
// solo para el código del fondo de PcConfig
const mono = JetBrains_Mono({ subsets: ["latin"], weight: "400", variable: "--f-mono", preload: false });

export const generateStaticParams = () => [{ lang: "es" }, { lang: "en" }];
export const dynamicParams = false;

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return (
    <html translate="no" lang={lang} className={[sans, serif, logoA, logoB, logoC, mono].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
