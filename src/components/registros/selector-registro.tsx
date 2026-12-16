"use client";

import { CajaCampo } from "@/components/ui";

import { agruparOpciones, valorOpcion, type OpcionRegistro } from "./ligados";

/** Lista de los registros propios, por categoría. El valor es `tipo:id` o vacío. */
export function SelectorRegistro({
  opciones,
  valor,
  poner,
  etiqueta,
  ayuda,
  errores,
  vacio,
  required,
  id = "campo-registro",
}: {
  opciones: readonly OpcionRegistro[];
  valor: string;
  poner: (valor: string) => void;
  etiqueta: string;
  ayuda?: string;
  errores?: string[] | undefined;
  /** Texto de la opción vacía, como «Sin registro». */
  vacio: string;
  required?: boolean;
  id?: string;
}) {
  const grupos = agruparOpciones(opciones);
  return (
    <CajaCampo etiqueta={etiqueta} idCampo={id} errores={errores} ayuda={ayuda} required={required}>
      {(describe) => (
        <select
          id={id}
          className="entrada"
          value={valor}
          onChange={(e) => poner(e.target.value)}
          aria-invalid={errores?.length ? true : undefined}
          aria-describedby={describe}
        >
          <option value="">{vacio}</option>
          {grupos.map((g) => (
            <optgroup key={g.tipo} label={g.nombre}>
              {g.opciones.map((o) => (
                <option key={o.id} value={valorOpcion(o)}>
                  {o.titulo}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </CajaCampo>
  );
}
