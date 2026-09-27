import type { Metadata } from "next";
import "./globals.css";
import "./live.css";
import "./features.css";

export const metadata: Metadata = {
  title: "Nerdora",
  description:
    "Descubra, organize e compartilhe seu universo nerd e otaku.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Nerdora",
  },
  icons: {
    icon: "/app-icon.png",
    shortcut: "/app-icon.png",
    apple: "/app-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
