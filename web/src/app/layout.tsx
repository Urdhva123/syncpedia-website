import type { Metadata, Viewport } from "next";
import { Fustat, Just_Me_Again_Down_Here } from "next/font/google";
import type { CSSProperties } from "react";
import "@/styles/syncpedia.css";
import "./globals.css";
import { MetaPixel } from "@/components/MetaPixel";

const fustat = Fustat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-fustat",
  display: "swap",
});

const script = Just_Me_Again_Down_Here({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Syncpedia - Learn without limits",
    template: "%s | Syncpedia",
  },
  description: "Syncpedia - learn practical skills from trusted experts, at your own pace.",
  metadataBase: new URL("https://www.syncpedia.in"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8f6f1",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fustat.variable} ${script.variable}`}>
      <body
        style={
          {
            ["--font-sans" as string]: "var(--font-fustat), sans-serif",
            ["--font-script" as string]: "var(--font-script-face), cursive",
          } as CSSProperties
        }
      >
        {children}
        <MetaPixel />
      </body>
    </html>
  );
}
