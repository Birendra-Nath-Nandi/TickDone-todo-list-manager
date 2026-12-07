import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TickDone — Make room for what matters",
    template: "%s · TickDone",
  },
  description:
    "A calm, fast, keyboard-first task manager. Organize projects, plan your day, and actually finish what matters.",
  openGraph: {
    title: "TickDone — Make room for what matters",
    description:
      "A calm, fast, keyboard-first task manager. Organize projects, plan your day, and actually finish what matters.",
    type: "website",
    siteName: "TickDone",
  },
  twitter: {
    card: "summary_large_image",
    title: "TickDone — Make room for what matters",
    description:
      "A calm, fast, keyboard-first task manager for people with better things to do.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f2ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0a" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('tickdone-theme')||'system';var d=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;document.documentElement.dataset.theme=d;document.documentElement.style.colorScheme=d;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${manrope.variable} ${instrument.variable} ${jetbrains.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
