import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MediCore — AI Medical Assistant",
    template: "%s | MediCore",
  },
  description:
    "AI-powered patient monitoring, symptom analysis, and medical report intelligence for modern healthcare.",
  keywords: ["medical AI", "patient monitoring", "symptom checker", "health AI"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-bg">{children}</body>
    </html>
  );
}
