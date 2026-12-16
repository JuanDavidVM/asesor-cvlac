import type { Metadata } from "next";

import { SubirEvidencias } from "@/components/evidencias/subir-evidencias";
import { Aviso } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/acciones";
import { MAXIMO_POR_CUENTA, tamanoLegible } from "@/features/evidencias/tipos";

import { opcionesRegistro } from "../opciones-registro";
import { EvidenciasFiltradas } from "./cliente";

export const metadata: Metadata = { title: "Evidencias" };
export const dynamic = "force-dynamic";

/**
 * Los soportes de todos los registros propios. CvLAC no recibe estos archivos,
 * pero la medición o el grupo pueden pedirlos.
 */
export default async function EvidenciasPage() {
  const [r, opciones] = await Promise.all([listarEvidencias(), opcionesRegistro()]);
  if (!r.ok) {
    return (
      <div className="contenedor">
        <Aviso tipo="error">{r.mensaje}</Aviso>
      </div>
    );
  }
  const { evidencias, bytes } = r.datos;
  const conSoporte = new Set(evidencias.map((e) => e.registro.id));
  const sinSoporte = opciones.filter((o) => !conSoporte.has(o.id)).length;

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Evidencias</h1>
          <p>Certificados, actas y soportes de tus registros. CvLAC no los recibe, pero la medición o tu grupo pueden pedirlos.</p>
        </div>
      </div>

      <div className="kpis-4">
        <div className="kpi-tarjeta">
          <strong>{evidencias.length}</strong>
          <span>Archivos, de {MAXIMO_POR_CUENTA} posibles</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{tamanoLegible(bytes)}</strong>
          <span>Ocupan</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{conSoporte.size}</strong>
          <span>Registros con soporte</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{sinSoporte}</strong>
          <span>Registros sin soporte</span>
        </div>
      </div>

      <div className="evidencias-rejilla">
        <div>
          {evidencias.length === 0 ? (
            <div className="panel vacio">
              <p>Aún no has subido evidencias.</p>
              <p className="sutil">También puedes adjuntarlas desde cada registro, al editarlo.</p>
            </div>
          ) : (
            <EvidenciasFiltradas evidencias={evidencias} />
          )}
        </div>
        <aside className="panel" id="subir" aria-labelledby="e-subir">
          <div className="seccion-titulo">
            <h2 id="e-subir">Subir evidencia</h2>
          </div>
          <SubirEvidencias opciones={opciones} />
        </aside>
      </div>
    </div>
  );
}
