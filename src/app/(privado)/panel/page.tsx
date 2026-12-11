import { redirect } from "next/navigation";

/** Ruta anterior al área privada actual. */
export default function PanelPage() {
  redirect("/inicio");
}
