import type { Metadata, Viewport } from "next";
import { Saira_Extra_Condensed, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

/* Trailer credit cards ("SHAH RUKH KHAN", "A SIDDHARTH ANAND FILM"): heavy, condensed, slanted. */
const display = Saira_Extra_Condensed({
  variable: "--f-display",
  subsets: ["latin"],
  weight: ["600", "800", "900"],
});

const body = Manrope({
  variable: "--f-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const mono = JetBrains_Mono({
  variable: "--f-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "KING — In cinemas 24.12.26 | Fan concept by Devansh Upadhyay",
  description:
    "A fan-made cinematic experience for Siddharth Anand's KING, starring Shah Rukh Khan. Designed and built by Devansh Upadhyay. Not affiliated with Red Chillies Entertainment or Marflix.",
  openGraph: {
    title: "KING — In cinemas 24.12.26 | Fan concept by Devansh Upadhyay",
    description:
      "A fan-made cinematic experience for Siddharth Anand's KING, starring Shah Rukh Khan. Designed and built by Devansh Upadhyay. Not affiliated with Red Chillies Entertainment or Marflix.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KING — In cinemas 24.12.26 | Fan concept by Devansh Upadhyay",
    description:
      "A fan-made cinematic experience for Siddharth Anand's KING, starring Shah Rukh Khan. Designed and built by Devansh Upadhyay. Not affiliated with Red Chillies Entertainment or Marflix.",
  },
};

export const viewport: Viewport = {
  themeColor: "#050404",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
