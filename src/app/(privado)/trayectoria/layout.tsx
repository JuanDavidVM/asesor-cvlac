import type { ReactNode } from "react";

import { Subsecciones } from "./subsecciones";

/** Formación, experiencia, proyectos e idiomas: las secciones de la Entrega 2. */
export default function LayoutTrayectoria({ children }: { children: ReactNode }) {
  return (
    <div className="contenedor">
      <Subsecciones />
      {children}
    </div>
  );
}
