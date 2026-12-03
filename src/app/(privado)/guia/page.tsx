import type { Metadata } from "next";
import Link from "next/link";

import { COLOR_FAMILIA } from "@/components/ui";
import { FAMILIAS, TIPOS } from "@/features/registros/catalogo";

export const metadata: Metadata = { title: "Guía" };

const PASOS = [
  { t: "Registra o importa", d: "Crea cada producto en Trayecta o importa la hoja de Excel donde ya los llevas." },
  { t: "Completa lo que pide CvLAC", d: "Cada registro muestra qué campo o soporte le falta. Haz clic en el faltante y te lleva al campo." },
  { t: "Adjunta el soporte", d: "Sube el PDF o la imagen desde el mismo registro: queda vinculado y su recordatorio se cierra solo." },
  { t: "Copia a CvLAC", d: "Cuando esté listo, abre «Copiar a CvLAC», sigue la ruta del menú y copia campo por campo." },
  { t: "Márcalo como reportado", d: "Si después cambias algo, Trayecta te avisa que hay que actualizarlo en CvLAC." },
];

export default function GuiaPage() {
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Guía</h1>
          <p>Cómo llevar tu producción de Trayecta a CvLAC, y qué pide cada tipo de producto.</p>
        </div>
      </div>

      <section className="panel" aria-labelledby="g-pasos" style={{ marginBottom: 18 }}>
        <h2 id="g-pasos" style={{ fontSize: 16, marginBottom: 12 }}>
          El recorrido, en cinco pasos
        </h2>
        <ol className="lista-simple">
          {PASOS.map((p, i) => (
            <li key={p.t} style={{ alignItems: "flex-start" }}>
              <span className="avatar" style={{ width: 28, height: 28, fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <b>{p.t}</b>
                <span className="muted" style={{ display: "block", fontSize: 14 }}>
                  {p.d}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="pila" style={{ gap: 18 }}>
        {FAMILIAS.map((f) => (
          <section key={f.clave} className="panel" aria-labelledby={`g-${f.clave}`}>
            <div className="fila" style={{ gap: 8 }}>
              <i className="punto-familia" style={{ background: COLOR_FAMILIA[f.clave] }} />
              <h2 id={`g-${f.clave}`} style={{ fontSize: 16 }}>
                {f.nombre}
              </h2>
            </div>
            <p className="muted" style={{ fontSize: 14, margin: "6px 0 10px" }}>
              {f.descripcion}
            </p>
            {TIPOS.filter((t) => t.familia === f.clave).map((t) => (
              <details key={t.clave} style={{ borderTop: "1px solid var(--linea)", padding: "10px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: 550 }}>{t.nombre}</summary>
                <div style={{ padding: "10px 0 4px 16px" }} className="pila">
                  <p className="sutil">{t.descripcion}</p>
                  <p style={{ fontSize: 14 }}>
                    En CvLAC: <span className="ruta-cvlac">{t.rutaCvlac}</span>
                  </p>
                  <p style={{ fontSize: 14 }}>
                    Pide: {t.campos.filter((c) => c.requerido).map((c) => c.etiqueta).join(", ")}
                    {t.requiereSoporte ? " y un soporte adjunto." : "."}
                  </p>
                  <div>
                    <Link href={`/registros/nuevo?tipo=${t.clave}`} className="btn btn-secundario btn-sm">
                      Registrar {t.nombre.toLowerCase()}
                    </Link>
                  </div>
                </div>
              </details>
            ))}
          </section>
        ))}
      </div>
      <p className="sutil" style={{ marginTop: 16 }}>
        Las rutas de menú de CvLAC son aproximadas: si alguna no coincide con lo que ves en CvLAC, avísale al equipo.
      </p>
    </div>
  );
}
