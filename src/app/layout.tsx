import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "San Valentin",
  description: "Feliz dia de San Valentin!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
