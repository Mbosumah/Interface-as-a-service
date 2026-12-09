import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";

import { IaasFrame } from "@/components/iaas/iaas-app";
import { IaasProvider } from "@/components/iaas/provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Interface as a Service",
  description:
    "The interface for headless software. Ask once, agents work your tools, and you stay in charge.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full">
        <TooltipProvider>
          <IaasProvider>
            <IaasFrame />
            {children}
          </IaasProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
