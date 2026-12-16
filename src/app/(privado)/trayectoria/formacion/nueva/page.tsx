import type { Metadata } from "next";

import { FormularioFormacion } from "../cliente";

export const metadata: Metadata = { title: "Nueva formación" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Nueva formación</h1>
          <p>Puedes guardarla con el título y la institución: mientras escribes verás lo que falta para CvLAC.</p>
        </div>
      </div>
      <FormularioFormacion />
    </>
  );
}
