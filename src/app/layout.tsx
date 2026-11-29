import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Utuego – Group Contribution & Cooperative Finance",
  description:
    "Utuego helps associations, cooperatives, and community groups manage contributions, track finances, verify receipts, and keep every member accountable — all in one transparent workspace.",
  keywords: "group contributions, cooperative finance, association management, Ajo, Esusu, Nigeria",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://utuego.com"),
  openGraph: {
    title: "Utuego – Group Contribution & Cooperative Finance",
    description:
      "Transparent contribution tracking for associations, cooperatives, and community groups.",
    url: "https://utuego.com",
    siteName: "Utuego",
    images: [{ url: "/utuego-logo.png", width: 400, height: 400 }],
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Utuego – Group Contribution & Cooperative Finance",
    description: "Transparent contribution tracking for associations, cooperatives, and community groups.",
    images: ["/utuego-logo.png"],
  },
  icons: {
    icon: "/utuego-logo.png",
    apple: "/utuego-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-slate-50 text-slate-900`}>
        {children}
      </body>
    </html>
  );
}
