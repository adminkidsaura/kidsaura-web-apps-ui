import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KidsAura",
  description: "Learning activities for children",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}