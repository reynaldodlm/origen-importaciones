import Link from "next/link";

const OPCIONES = [
  { href: "/muestras/unida", n: "4", t: "Las tres unidas", d: "Una sola historia: el mundo al abrir, el contenedor para decir qué traes y la grúa para llevarlo a tu ciudad." },
  { href: "/muestras/1", n: "1", t: "Tu contenedor", d: "Un contenedor enorme llega y lo llenas contestando tres preguntas. Al bajar, el mundo gira hasta México." },
  { href: "/muestras/2", n: "2", t: "El mundo", d: "El globo de día y a color. Eliges China o Turquía, gira y se dibuja la ruta con el barco." },
  { href: "/muestras/3", n: "3", t: "Arma tu carga", d: "Una grúa de puerto baja un contenedor por cada respuesta y el tráiler se lleva tu carga." },
];

export default function Muestras() {
  return (
    <main className="mx-auto min-h-dvh max-w-[720px] px-5 py-16 text-[#101114]">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#555D69]">Vista previa</p>
      <h1 className="mt-2 text-[40px] font-[650] leading-tight tracking-[-0.04em]">La portada</h1>
      <p className="mt-2 text-[17px] text-[#555D69]">Solo la primera pantalla. Los ejemplos están marcados.</p>
      <ul className="mt-8 grid gap-3">
        {OPCIONES.map((o) => (
          <li key={o.href}>
            <Link href={o.href} className="flex items-center gap-4 rounded-2xl border border-[#E6E8EC] p-5 transition hover:border-[#101114]">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#101114] text-[18px] font-bold text-white">{o.n}</span>
              <span>
                <span className="block text-[18px] font-semibold">{o.t}</span>
                <span className="block text-[15px] text-[#555D69]">{o.d}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
