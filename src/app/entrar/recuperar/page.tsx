import type { Metadata } from "next";
import { PedirEnlace } from "../forms";
import { Marco } from "../marco";

export const metadata: Metadata = { title: "Recupera tu acceso" };

export default function RecuperarPage() {
  return (
    <Marco>
      <PedirEnlace />
    </Marco>
  );
}
