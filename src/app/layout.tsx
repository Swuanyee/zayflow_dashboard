import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZayFlow Superadmin",
  description: "Superadmin dashboard for ZayFlow organizations, catalog, inventory, sales, sync health, and moderation.",
  icons: {
    icon: "/zayflow-app-icon.png",
    apple: "/zayflow-app-icon.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
