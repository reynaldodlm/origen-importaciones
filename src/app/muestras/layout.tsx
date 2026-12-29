import type { Metadata } from "next";
import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource-variable/sora";
import "@fontsource-variable/big-shoulders-display";
import { Selector } from "@/components/muestras/selector";

export const metadata: Metadata = { title: "Traemos tu producto de China o Turquía" };

export default function MuestrasLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Selector />
    </>
  );
}
