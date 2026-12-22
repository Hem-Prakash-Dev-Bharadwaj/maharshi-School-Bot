import type { Metadata } from "next";
import "./globals.css";
import SecurityGuard from "@/components/SecurityGuard";

export const metadata: Metadata = {
  title: "Maharshi Sandipani School AI Assistant",
  description: "AI Assistant for Maharshi Sandipani School, Powered by BetaVision-AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col select-none">
        <SecurityGuard />
        {children}
      </body>
    </html>
  );
}
