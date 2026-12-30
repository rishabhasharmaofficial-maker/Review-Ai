
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReviewAI - AI Powered Review Management System",
  description:
    "Manage customer feedback using AI, QR codes, NFC and business analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
