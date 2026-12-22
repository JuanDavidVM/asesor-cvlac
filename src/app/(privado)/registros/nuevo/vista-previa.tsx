import { Fragment } from "react";

import { Icono } from "@/components/iconos";
import { mesCorto } from "@/components/ui";
import { camposVigentes, legible, type TipoRegistro } from "@/features/registros/catalogo";

/** El registro tal como va quedando. Tocar un dato lleva a su paso. */
export function VistaPrevia({
  tipo,
  valores,
  archivo,
  activos,
  irA,
}: {
  tipo: TipoRegistro;
  valores: Record<string, string>;
  archivo: File | null;
  activos: string[];
  irA: (campo: string) => void;
}) {
  const vigentes = camposVigentes(tipo, valores);
  const visibles = vigentes.filter((c) => c.clave !== tipo.campoTitulo && (!c.extra || valores[c.clave]?.trim()));
  const pide = vigentes.filter((c) => c.requerido);
  const total = pide.length;
  const listos = pide.filter((c) => valores[c.clave]?.trim()).length;
  const titulo = valores[tipo.campoTitulo]?.trim();
  return (
    <aside className="previa" aria-label="Vista previa del registro">
      <div className="previa-cabeza">
        <span className="ficha-icono">
          <Icono nombre={tipo.clave} />
        </span>
        <p>{listos === total ? "Listo para CvLAC" : `${listos} de ${total} datos`}</p>
      </div>
      <button type="button" className="previa-titulo" data-vacio={!titulo || undefined} data-activo={activos.includes(tipo.campoTitulo) || undefined} onClick={() => irA(tipo.campoTitulo)}>
        {titulo || tipo.campos.find((c) => c.clave === tipo.campoTitulo)?.etiqueta}
      </button>
      <div className="previa-medida" aria-hidden="true">
        <i style={{ transform: `scaleX(${listos / total})` }} />
      </div>
      <dl>
        {visibles.map((c) => {
          const v = valores[c.clave]?.trim();
          return (
            <div key={c.clave} data-activo={activos.includes(c.clave) || undefined}>
              <button type="button" onClick={() => irA(c.clave)}>
                <dt>{c.etiqueta}</dt>
                <dd key={v ? "lleno" : "vacio"} data-vacio={!v || undefined}>
                  {v ? (c.tipo === "mes" && v.length === 7 ? mesCorto(v) : legible(c, v)) : c.requerido ? "Falta" : "Opcional"}
                </dd>
              </button>
            </div>
          );
        })}
        {tipo.requiereSoporte ? (
          <div data-activo={activos.includes("_soporte") || undefined}>
            <button type="button" onClick={() => irA("_soporte")}>
              <dt>Soporte</dt>
              <dd key={archivo ? "lleno" : "vacio"} data-vacio={!archivo || undefined}>
                {archivo ? archivo.name : "Conviene"}
              </dd>
            </button>
          </div>
        ) : null}
      </dl>
      <p className="ruta-cvlac previa-ruta">
        {tipo.rutaCvlac.split("›").map((t, i) => (
          <Fragment key={t}>
            {i ? <Icono nombre="seguir" tamano={13} /> : null}
            {t.trim()}
          </Fragment>
        ))}
      </p>
    </aside>
  );
}
