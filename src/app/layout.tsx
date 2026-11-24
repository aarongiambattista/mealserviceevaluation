import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meal Kit Value (v1) — Meal Delivery vs. Grocery Store Value Evaluator",
  description:
    "Upload up to 10 meal screenshots or copy/paste recipes from HelloFresh, Blue Apron, Home Chef, Dinnerly & more to compare real grocery ingredient costs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8f7f4] text-zinc-900 selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
