"use client";

import { CajaCampo } from "@/components/ui";

import type { CampoFormulario, Valores } from "./campos";

/** Lleva a la persona al primer campo con error: el aviso general queda arriba. */
export function enfocarPrimerError() {
  requestAnimationFrame(() => {
    const campo = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    campo?.focus();
    campo?.scrollIntoView({ block: "center" });
  });
}

/** Un campo del formulario según su clase, con etiqueta, ayuda y errores. */
export function ControlCampo({
  campo,
  valor,
  poner,
  errores,
  required,
  exigidoCvlac,
  inactivo = false,
  sugerencias,
}: {
  campo: CampoFormulario;
  valor: Valores[string] | undefined;
  poner: (clave: string, valor: string | string[]) => void;
  errores: string[] | undefined;
  required: boolean;
  exigidoCvlac: boolean;
  inactivo?: boolean;
  sugerencias?: string[] | undefined;
}) {
  const idCampo = `campo-${campo.clave}`;
  const texto = typeof valor === "string" ? valor : "";
  const ancho =
    campo.ancho || campo.clase === "lista" || campo.clase === "largo" || campo.clase === "roles" || campo.clave === "titulo";
  const comunes = {
    id: idCampo,
    name: campo.clave,
    required,
    disabled: inactivo,
    "aria-invalid": errores?.length ? true : undefined,
  } as const;

  return (
    <div className={ancho ? "ancho-completo" : undefined}>
      <CajaCampo
        etiqueta={campo.etiqueta}
        idCampo={idCampo}
        errores={errores}
        ayuda={campo.ayuda}
        required={required}
        exigidoCvlac={exigidoCvlac}
      >
        {(describe) => {
          switch (campo.clase) {
            case "opcion":
            case "mes":
              return (
                <select {...comunes} className="entrada" aria-describedby={describe} value={texto} onChange={(e) => poner(campo.clave, e.target.value)}>
                  <option value="">Sin elegir</option>
                  {campo.opciones?.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.texto}
                    </option>
                  ))}
                </select>
              );
            case "si-no":
              return (
                <label className="casilla">
                  <input
                    {...comunes}
                    type="checkbox"
                    aria-describedby={describe}
                    checked={texto === "true"}
                    onChange={(e) => poner(campo.clave, e.target.checked ? "true" : "")}
                  />
                  <span>Sí</span>
                </label>
              );
            case "roles": {
              const marcados = Array.isArray(valor) ? valor : [];
              return (
                <div className="chips" role="group" aria-describedby={describe}>
                  {campo.opciones?.map((o) => {
                    const activo = marcados.includes(o.valor);
                    return (
                      <button
                        key={o.valor}
                        type="button"
                        className="chip"
                        aria-pressed={activo}
                        onClick={() => poner(campo.clave, activo ? marcados.filter((m) => m !== o.valor) : [...marcados, o.valor])}
                      >
                        {o.texto}
                      </button>
                    );
                  })}
                </div>
              );
            }
            case "lista":
            case "largo":
              return (
                <>
                  <textarea
                    {...comunes}
                    className="entrada"
                    rows={campo.clase === "largo" ? 4 : 3}
                    maxLength={campo.maximo}
                    aria-describedby={describe}
                    value={texto}
                    onChange={(e) => poner(campo.clave, e.target.value)}
                  />
                  {sugerencias?.length ? (
                    <Sugerencias
                      sugerencias={sugerencias}
                      actuales={texto}
                      agregar={(palabra) => poner(campo.clave, texto.trim() ? `${texto.trimEnd()}\n${palabra}` : palabra)}
                    />
                  ) : null}
                </>
              );
            default: {
              // Listas de CvLAC cuyas opciones no se conocen completas: texto con sugerencias.
              const conSugerencias = campo.clase === "texto" && Boolean(sugerencias?.length);
              return (
                <>
                <input
                  {...comunes}
                  list={conSugerencias ? `${idCampo}-sugerencias` : undefined}
                  className="entrada"
                  type={campo.clase === "fecha" ? "date" : campo.clase === "mes-anio" ? "month" : "text"}
                  inputMode={campo.clase === "numero" || campo.clase === "pesos" ? "numeric" : undefined}
                  placeholder={campo.clase === "mes-anio" ? "AAAA-MM" : campo.clase === "pesos" ? "1.500.000" : undefined}
                  maxLength={campo.maximo}
                  aria-describedby={describe}
                  value={texto}
                  onChange={(e) => poner(campo.clave, e.target.value)}
                />
                {conSugerencias ? (
                  <datalist id={`${idCampo}-sugerencias`}>
                    {sugerencias!.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                ) : null}
                </>
              );
            }
          }
        }}
      </CajaCampo>
    </div>
  );
}

function Sugerencias({ sugerencias, actuales, agregar }: { sugerencias: string[]; actuales: string; agregar: (p: string) => void }) {
  const usadas = new Set(actuales.split("\n").map((l) => l.trim()));
  const libres = sugerencias.filter((s) => !usadas.has(s)).slice(0, 12);
  if (libres.length === 0) return null;
  return (
    <div className="chips" style={{ marginTop: 6 }} aria-label="Palabras clave que ya usaste">
      {libres.map((s) => (
        <button key={s} type="button" className="chip" onClick={() => agregar(s)}>
          + {s}
        </button>
      ))}
    </div>
  );
}
