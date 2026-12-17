import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pagos" };

export default function Pagos() {
  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-8 lg:pt-12">
      <h1 className="text-[32px] font-semibold tracking-[-0.03em] sm:text-[44px]">Pagos</h1>
      <div className="mt-8 overflow-hidden rounded-[1.75rem] bg-navy p-8 text-white">
        <p className="text-[40px]">🔐</p>
        <p className="mt-4 text-[20px] font-semibold">Aún no hay nada que pagar</p>
        <p className="mt-2 max-w-[460px] text-[15px] text-white/65">
          Los pagos aparecen cuando aceptas una cotización. Cada comprobante que subas lo revisa finanzas antes de darlo
          por recibido: subir un comprobante no confirma el pago.
        </p>
      </div>
    </div>
  );
}
