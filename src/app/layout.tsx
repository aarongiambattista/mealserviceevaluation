import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Meal Kit Value — Meal delivery vs. grocery evaluator",
  description:
    "Compare a meal-kit plan (HelloFresh, Blue Apron, Home Chef, Dinnerly) against what the same ingredients cost at a grocery store, one meal at a time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[var(--background)] font-sans text-[var(--foreground)] selection:bg-[#172A43] selection:text-white">
        {children}
      </body>
    </html>
  );
}
