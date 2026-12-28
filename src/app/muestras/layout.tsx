import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import { Selector } from "@/components/muestras/selector";

export const metadata: Metadata = { title: "Tres portadas para elegir" };

export default function MuestrasLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Selector />
    </>
  );
}
