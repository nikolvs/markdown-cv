import type { Metadata, Viewport } from "next";
import { PwaProvider } from "@/components/pwa-provider";
import { getBasePath } from "@/lib/pwa/base-path";
import "./globals.css";

const basePath = getBasePath();

export const metadata: Metadata = {
  title: "Markdown CV",
  description:
    "Markdown-first, ATS-friendly resume builder that runs entirely in your browser.",
  manifest: `${basePath}/manifest.webmanifest`,
  appleWebApp: {
    title: "Markdown CV",
    capable: true,
    statusBarStyle: "default",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [{ url: `${basePath}/icon.svg`, type: "image/svg+xml" }],
    apple: `${basePath}/icons/apple-touch-icon-180.png`,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
