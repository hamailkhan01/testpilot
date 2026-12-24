import type { Metadata } from "next";
import "./globals.css";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: "TestPilot | AI test generation and running",
  description: "Write a user story in plain English. TestPilot writes the test plan, adds edge cases, generates Playwright code and runs it live.",
  openGraph: { title: "TestPilot: from user story to running tests", description: "Plain-English stories in, Playwright tests out, run live in your browser.", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
