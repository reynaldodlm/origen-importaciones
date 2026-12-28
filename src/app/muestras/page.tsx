import Link from "next/link";

const OPCIONES = [
  { href: "/muestras/1", n: "1", t: "El contenedor", d: "Un tráiler enorme al frente. Al elegir un servicio cambia lo que va dentro." },
  { href: "/muestras/2", n: "2", t: "La ruta", d: "Un mapa claro con los barcos saliendo de China y de Turquía hacia México." },
  { href: "/muestras/3", n: "3", t: "Cotiza aquí", d: "La cotización empieza en la primera pantalla y la carga se llena a la vista." },
];

export default function Muestras() {
  return (
    <main className="mx-auto min-h-dvh max-w-[720px] px-5 py-16 text-[#101114]">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#555D69]">Vista previa</p>
      <h1 className="mt-2 text-[40px] font-[650] leading-tight tracking-[-0.04em]">Tres portadas para elegir</h1>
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
