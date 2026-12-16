import type { Metadata } from "next";

import { FormularioExperiencia } from "../cliente";

export const metadata: Metadata = { title: "Nueva experiencia" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Nueva experiencia</h1>
          <p>Puedes guardarla con la institución: mientras escribes verás lo que falta para CvLAC.</p>
        </div>
      </div>
      <FormularioExperiencia />
    </>
  );
}
