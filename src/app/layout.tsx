import type { Metadata, Viewport } from "next";
import "./globals.css";
import { MARCA } from "@/lib/marca";

export const metadata: Metadata = {
  title: { default: `${MARCA.nombre} · Importa de China y Turquía sin adivinar`, template: `%s · ${MARCA.nombre}` },
  description:
    "Cuéntanos qué quieres traer. Un asesor lo convierte en un encargo claro, busca proveedores y te acompaña hasta que llega a México.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F3F1E4",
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
