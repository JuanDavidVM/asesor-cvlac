import Link from "next/link";

import { ListaEvidencias } from "@/components/evidencias/lista-evidencias";
import { SubirEvidencias } from "@/components/evidencias/subir-evidencias";
import { ListaRecordatorios } from "@/components/recordatorios/lista-recordatorios";
import { Aviso } from "@/components/ui";
import { fechaActualColombia } from "@/features/comun/fechas";
import type { TipoRegistro } from "@/features/comun/registros";
import { listarEvidencias } from "@/features/evidencias/acciones";
import { listarRecordatorios } from "@/features/recordatorios/acciones";

/**
 * Evidencias y recordatorios de un registro, bajo su formulario de edición. Las
 * consultas filtran por el registro y por el propietario de la sesión: un
 * registro ajeno no llega hasta aquí, y aunque llegara, no traería nada.
 */
export async function ApoyosRegistro({ tipo, id }: { tipo: TipoRegistro; id: string }) {
  const filtro = { registroTipo: tipo, registroId: id };
  const [evidencias, recordatorios] = await Promise.all([listarEvidencias(filtro), listarRecordatorios(filtro)]);
  const hoy = fechaActualColombia().iso;

  return (
    <div className="apoyos-rejilla">
      <section className="panel" aria-labelledby="a-evidencias">
        <div className="seccion-titulo">
          <h2 id="a-evidencias">Evidencias</h2>
          <Link href="/evidencias">Ver todas</Link>
        </div>
        {!evidencias.ok ? (
          <Aviso tipo="error">{evidencias.mensaje}</Aviso>
        ) : (
          <div className="pila" style={{ gap: 12 }}>
            {evidencias.datos.evidencias.length ? (
              <ListaEvidencias evidencias={evidencias.datos.evidencias} mostrarRegistro={false} />
            ) : (
              <p className="muted">Sin soportes todavía. Adjunta el certificado, el acta o lo que lo respalde.</p>
            )}
            <SubirEvidencias registro={{ tipo, id }} />
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="a-recordatorios">
        <div className="seccion-titulo">
          <h2 id="a-recordatorios">Recordatorios</h2>
          <Link className="btn btn-secundario btn-sm" href={`/recordatorios/nuevo?tipo=${tipo}&id=${id}`}>
            Nuevo recordatorio
          </Link>
        </div>
        {!recordatorios.ok ? (
          <Aviso tipo="error">{recordatorios.mensaje}</Aviso>
        ) : recordatorios.datos.recordatorios.length ? (
          <ListaRecordatorios recordatorios={recordatorios.datos.recordatorios} hoy={hoy} mostrarRegistro={false} />
        ) : (
          <p className="muted">Ninguno. Crea uno para no olvidar reportarlo o adjuntar su soporte.</p>
        )}
      </section>
    </div>
  );
}
