"use client";

import { useState } from "react";
import { guardarEspecialista, guardarProveedor } from "@/app/admin/operacion-actions";
import { Campo, Forma, Opciones } from "@/components/negocio/acciones";
import { cx } from "@/components/ui";

/** Un botón que abre un formulario corto para sumar a alguien al directorio. */
function Abrir({ titulo, sub, children }: { titulo: string; sub: string; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  return (
    <section className="overflow-clip rounded-[24px] bg-white shadow-[inset_0_0_0_1px_var(--color-line)]">
      <button type="button" onClick={() => setOn(!on)} aria-expanded={on} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{titulo}</span>
          <span className="mt-0.5 block text-[12.5px] text-ink-2">{sub}</span>
        </span>
        <span
          className={cx("grid size-9 shrink-0 place-items-center rounded-full bg-action text-[20px] leading-none text-white transition", on && "rotate-45")}
        >
          +
        </span>
      </button>
      {on && <div className="px-4 pb-5 sm:px-5">{children}</div>}
    </section>
  );
}

export function NuevoProveedor() {
  return (
    <Abrir titulo="Agregar fábrica" sub="Nombre, país y qué hace. Luego la eliges al ordenar.">
      <Forma action={guardarProveedor} boton="Guardar fábrica">
        <Campo label="Nombre" name="nombre" required minLength={2} maxLength={160} placeholder="Como aparece en su factura" />
        <div className="grid grid-cols-2 gap-2">
          <Opciones
            label="País"
            name="pais"
            opciones={[
              ["CN", "China"],
              ["TR", "Turquía"],
              ["MX", "México"],
              ["OTRO", "Otro"],
            ]}
          />
          <Campo label="Ciudad" name="ciudad" maxLength={80} />
        </div>
        <Campo label="Qué fabrica (opcional)" name="giro" maxLength={80} />
        <Campo label="Contacto (opcional)" name="contacto" maxLength={160} hint="Solo lo ve tu equipo." />
      </Forma>
    </Abrir>
  );
}

export function NuevoEspecialista() {
  return (
    <Abrir titulo="Agregar especialista" sub="Agente aduanal, inspección, flete o almacén.">
      <Forma action={guardarEspecialista} boton="Guardar especialista">
        <Campo label="Nombre" name="nombre" required minLength={2} maxLength={160} />
        <div className="grid grid-cols-2 gap-2">
          <Opciones
            label="Qué hace"
            name="tipo"
            opciones={[
              ["agente_aduanal", "Agente aduanal"],
              ["inspeccion", "Inspección"],
              ["flete", "Flete"],
              ["almacen", "Almacén"],
              ["otro", "Otro"],
            ]}
          />
          <Campo label="Dónde" name="ciudad" maxLength={80} placeholder="Manzanillo" />
        </div>
        <Campo label="Contacto (opcional)" name="contacto" maxLength={160} hint="Solo lo ve tu equipo." />
      </Forma>
    </Abrir>
  );
}
