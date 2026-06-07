import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mulla Sovereign Admin",
  description: "Central Reserve management for KES & USD currency ecosystems",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased font-manrope bg-background text-on-background min-h-screen">
        {children}
      </body>
    </html>
  );
}
