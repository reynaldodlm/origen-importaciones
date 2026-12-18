import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Cover, Masthead } from "@/components/editorial/cover";
import { Colofon, Empezar, Encargo, Evidencia, Interlude, Kilo, Origins, Sumario } from "@/components/editorial/chapters";
import { Route } from "@/components/editorial/route";
import { Film } from "@/components/editorial/film";
import { Crossing } from "@/components/editorial/crossing";

export default function Home() {
  return (
    <main className="editorial flex-1 overflow-x-clip bg-paper">
      <SmoothScroll />
      <Masthead />
      <Cover />
      <Film />
      <Sumario />
      <Encargo />
      <Origins />
      <Interlude slot="bosphorus" kicker="Estambul · El Bósforo" lines={["Dos orígenes.", <em key="u">Un solo expediente.</em>]} />
      <Route />
      <Kilo />
      <Crossing>
        <Interlude slot="crane" kicker="En tránsito" lines={["Lo que se mueve,", <em key="d">se documenta.</em>]} />
      </Crossing>
      <Evidencia />
      <Empezar />
      <Colofon />
    </main>
  );
}
