import { Logo } from "@/components/ui";
import { Hero } from "@/components/landing/hero";
import { Marquee } from "@/components/landing/marquee";
import { Story } from "@/components/landing/story";
import { Entries, FinalCta, Kilo, Manifesto, Stages } from "@/components/landing/sections";
import { SmoothScroll } from "@/components/motion/smooth-scroll";

export default function Home() {
  return (
    <main className="flex-1 overflow-x-clip">
      <SmoothScroll />
      <Hero />
      <Marquee />
      <Manifesto />
      <Story />
      <Stages />
      <Kilo />
      <Entries />
      <FinalCta />
      <footer className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-10 text-[12px] text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p>ORIGEN es un nombre provisional. Vista previa en construcción. Las imágenes son ilustrativas.</p>
      </footer>
    </main>
  );
}
