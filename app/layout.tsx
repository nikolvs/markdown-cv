import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Markdown CV",
  description:
    "Markdown-first, ATS-friendly resume builder that runs entirely in your browser.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
