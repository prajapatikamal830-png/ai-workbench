import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Swaraj // Sovereign AI Workbench",
  description:
    "Sovereign On-Premise Agentic AI Workbench using Open-Weight Multimodal LLMs for Confidential Industrial Work",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased light">
      <body className="h-full w-full bg-[#ffffff] text-[#14213d] font-sans overflow-hidden">
        {children}
      </body>
    </html>
  );
}
