import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "College Web App — GEC Mosalehosahalli",
    template: "%s | College Web App",
  },
  description:
    "Unified Academic & Institutional Management Web Platform for Students, Teachers, and Administrators at Government Engineering College, Mosalehosahalli, Hassan.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

