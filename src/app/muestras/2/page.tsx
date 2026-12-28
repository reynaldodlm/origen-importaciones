import { PortadaRuta } from "@/components/muestras/ruta";
import { mapaPortada } from "@/lib/mapa";

export const metadata = { title: "Opción 2 · La ruta" };

export default function Muestra2() {
  return <PortadaRuta mapa={mapaPortada()} />;
}
