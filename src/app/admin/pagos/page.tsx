import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { Cifra, Cuerpo, PageHeader } from "@/components/page-header";
import { Icon } from "@/components/icons";
import { Cuentas, Revision, type Account, type ReviewRow } from "./controls";

export const metadata: Metadata = { title: "Pagos" };

export default async function PagosPanel() {
  const s = await requireStaff();
  const finanzas = s.staffRoles.some((r) => r === "finanzas" || r === "direccion");
  if (!finanzas) {
    return (
      <>
        <PageHeader label="Dinero" title="Pagos" accent="Solo finanzas y dirección" />
        <Cuerpo>
          <div className="card p-6 sm:p-8">
            <p className="flex items-center gap-2 text-[15px] font-semibold">
              <Icon.Lock size={15} /> Los pagos los revisan finanzas y dirección.
            </p>
            <p className="mt-2 text-[14px] text-ink-2">
              Si tu cliente subió un comprobante, ya les llegó a ellos.{" "}
              <Link href="/admin/solicitudes" className="font-medium text-ink underline">
                Volver a solicitudes
              </Link>
            </p>
          </div>
        </Cuerpo>
      </>
    );
  }

  const [{ data: rows }, { data: accounts }] = await Promise.all([
    s.supabase.rpc("payments_to_review"),
    s.supabase
      .from("bank_accounts")
      .select("id, holder, bank, clabe, active, created_by, created_at, approved_by, approved_at")
      .order("created_at", { ascending: false }),
  ]);
  const list = (rows ?? []) as ReviewRow[];
  const open = list.filter((r) => r.status === "en_revision");
  const isDireccion = s.staffRoles.includes("direccion");

  return (
    <>
      <PageHeader
        label="Dinero"
        title="Pagos"
        accent={open.length ? `${open.length} por revisar` : "Nada por revisar"}
        right={
          <dl className="flex gap-4 sm:gap-6">
            <Cifra k="Por revisar" v={open.length} tone={open.length ? "pending" : undefined} />
            <Cifra k="Confirmados" v={list.filter((r) => r.status === "confirmado").length} />
          </dl>
        }
      />
      <Cuerpo>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <Revision rows={list} me={s.uid} />
          <Cuentas accounts={(accounts ?? []) as Account[]} me={s.uid} canApprove={isDireccion} />
        </div>
      </Cuerpo>
    </>
  );
}
