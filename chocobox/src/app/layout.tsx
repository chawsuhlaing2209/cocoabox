import type { Metadata } from "next";
import { Baloo_2, Inter } from "next/font/google";
import "../design/globals.css";

const headingFont = Baloo_2({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading",
});

const bodyFont = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "ChocoBox",
  description: "A warm little box for gentle messages.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${headingFont.variable} ${bodyFont.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}

