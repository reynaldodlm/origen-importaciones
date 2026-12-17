import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ORIGEN · Importa de China y Turquía sin adivinar", template: "%s · ORIGEN" },
  description:
    "Cuéntanos qué quieres traer. Un asesor lo convierte en un encargo claro, busca proveedores y te acompaña hasta que llega a México.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#030D1C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
