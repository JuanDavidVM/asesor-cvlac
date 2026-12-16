import type { Metadata } from "next";

import { FormularioProyecto } from "../cliente";

export const metadata: Metadata = { title: "Nuevo proyecto" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Nuevo proyecto</h1>
          <p>Puedes guardarlo con el título: mientras escribes verás lo que falta para CvLAC.</p>
        </div>
      </div>
      <FormularioProyecto />
    </>
  );
}
