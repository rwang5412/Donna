import { DecisionLogProvider } from "@/components/providers/DecisionLogProvider";
import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  title: "Donna — Intake Screening",
  description:
    "AI-assisted legal intake screener with auditable deterministic workflows",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${sourceSerif.variable} h-full`}
    >
      <body className="min-h-full antialiased font-sans">
        <DecisionLogProvider>{children}</DecisionLogProvider>
      </body>
    </html>
  );
}
