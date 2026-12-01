import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KidsAura",
  description: "Learning activities for children",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="bg-[#1e332d] px-4 py-2 text-center text-xs font-semibold text-white">
          DEMO MODE · No account or database connection
        </div>
        {children}
      </body>
    </html>
  );
}