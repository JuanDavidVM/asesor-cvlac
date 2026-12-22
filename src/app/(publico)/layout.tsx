import type { ReactNode } from "react";

import "./acceso.css";
import { Panel } from "./panel";

/**
 * Layout del acceso: el panel a la izquierda y el formulario a la derecha. En
 * celular el panel queda en una franja, para que el formulario se vea completo
 * con el teclado abierto. Cada página decide si redirige a quien ya entró.
 */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <main className="acceso">
      <Panel />
      <section className="acceso-form">
        <div className="acceso-form-interior">{children}</div>
      </section>
    </main>
  );
}
