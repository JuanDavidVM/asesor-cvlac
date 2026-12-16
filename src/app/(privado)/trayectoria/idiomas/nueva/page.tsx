import type { Metadata } from "next";

import { FormularioIdioma } from "../cliente";

export const metadata: Metadata = { title: "Nuevo idioma" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Nuevo idioma</h1>
          <p>CvLAC pide el idioma y tu nivel de lectura, escritura, habla y escucha.</p>
        </div>
      </div>
      <FormularioIdioma />
    </>
  );
}
