import type { Metadata } from "next";

import { Importador } from "./importador";

export const metadata: Metadata = { title: "Importar desde Excel" };
export const dynamic = "force-dynamic";

export default function ImportarPage() {
  return (
    <div className="contenedor">
      <Importador />
    </div>
  );
}
