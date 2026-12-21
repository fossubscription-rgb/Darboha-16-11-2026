import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SchoolNotify · Finland Oman School",
  description: "Finland Oman School attendance and parent notification portal",
  icons: { icon: "/fos-logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
