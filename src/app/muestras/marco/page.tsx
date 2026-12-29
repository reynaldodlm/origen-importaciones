// TEMPORAL: marco para revisar pantallas a 360/390 px en la vista previa. Se quita al terminar.
import { notFound } from "next/navigation";

export default async function Marco({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV !== "preview") notFound();
  const sp = await searchParams;
  const w = Number(sp.w) === 390 ? 390 : 360;
  const src = typeof sp.src === "string" && sp.src.startsWith("/") && !sp.src.startsWith("//") ? sp.src : "/app";
  return (
    <div style={{ background: "#999", minHeight: "100vh", padding: 0 }}>
      <iframe title="marco" src={src} style={{ width: w, height: 1400, border: 0, background: "#fff", display: "block" }} />
    </div>
  );
}
