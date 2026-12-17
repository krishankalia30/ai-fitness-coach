import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FitnessProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "AI Fitness Coach — Your Personal AI Fitness Partner",
  description:
    "Track calories and nutrition, analyze meals with AI vision, build workout routines, monitor habits, analyze exercise form, and export PDF fitness reports.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI Fitness Coach",
  },
};

export const viewport: Viewport = {
  themeColor: "#101114",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark h-full antialiased"
    >
      <body className="min-h-full bg-[#101114] text-white font-sans">
        <PwaRegister />
        <FitnessProvider>
          <AppShell>{children}</AppShell>
        </FitnessProvider>
      </body>
    </html>
  );
}
