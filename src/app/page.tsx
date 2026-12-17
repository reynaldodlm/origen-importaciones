import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Cover, Masthead } from "@/components/editorial/cover";
import { Colofon, Empezar, Encargo, Evidencia, Interlude, Kilo, Sumario } from "@/components/editorial/chapters";
import { Route } from "@/components/editorial/route";

export default function Home() {
  return (
    <main className="editorial flex-1 overflow-x-clip bg-paper">
      <SmoothScroll />
      <Masthead />
      <Cover />
      <Sumario />
      <Encargo />
      <Interlude slot="bosphorus" kicker="Estambul · El Bósforo" lines={["Dos orígenes.", <em key="u">Un solo expediente.</em>]} />
      <Route />
      <Kilo />
      <Evidencia />
      <Empezar />
      <Colofon />
    </main>
  );
}
