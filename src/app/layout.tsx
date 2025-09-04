import type { Metadata } from "next";
import "./globals.css";
import { NextAuthProvider } from "@/components/providers/session-provider";

export const metadata: Metadata = {
  title: "Time Management System | AI-Powered Scheduling",
  description: "AI-powered time management application with terminal aesthetic and intelligent scheduling optimization.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <NextAuthProvider>
          {children}
        </NextAuthProvider>
      </body>
    </html>
  );
}
