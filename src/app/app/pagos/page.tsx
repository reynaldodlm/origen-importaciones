import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: "Pagos" };

export default function Pagos() {
  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-8 lg:pt-12">
      <h1 className="text-[32px] font-semibold tracking-[-0.03em] sm:text-[44px]">Pagos</h1>
      <div className="mt-8 grid items-center gap-6 overflow-hidden rounded-[1.75rem] bg-surface p-6 shadow-[0_0_0_1px_var(--color-line)] sm:grid-cols-[180px_1fr] sm:p-8">
        <Image src="/visuales/08-vacio-pagos-512.webp" alt="" width={180} height={180} className="mx-auto rounded-[1.5rem]" />
        <div>
          <p className="text-[20px] font-semibold">Aún no hay nada que pagar</p>
          <p className="mt-2 max-w-[460px] text-[15px] text-ink-2">
            Los pagos aparecen cuando aceptas una cotización. Cada comprobante que subas lo revisa finanzas antes de darlo
            por recibido: subir un comprobante no confirma el pago.
          </p>
        </div>
      </div>
    </div>
  );
}
