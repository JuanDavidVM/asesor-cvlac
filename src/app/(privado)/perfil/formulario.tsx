"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso, Campo } from "@/components/ui";
import { cerrarSesion } from "@/features/auth/acciones";
import { actualizarPerfil } from "@/features/perfil/acciones";
import { MAXIMO_AREA_INVESTIGACION, MAXIMO_INSTITUCION, MAXIMO_RESUMEN, MAXIMO_TITULO_PROFESIONAL } from "@/features/perfil/limites";

interface Datos {
  nombre: string;
  correo: string;
  tituloProfesional: string;
  areaInvestigacion: string;
  institucion: string;
  resumen: string;
}

export function FormularioPerfil({ perfil }: { perfil: Datos }) {
  const router = useRouter();
  const [v, setV] = useState(perfil);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const cambio = (k: keyof Datos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    iniciar(async () => {
      const r = await actualizarPerfil({
        tituloProfesional: v.tituloProfesional,
        areaInvestigacion: v.areaInvestigacion,
        institucion: v.institucion,
        resumen: v.resumen,
      });
      if (r.ok) {
        setErrores({});
        setAviso({ tipo: "ok", texto: "Perfil guardado." });
      } else {
        setErrores(r.errores);
        setAviso({ tipo: "error", texto: Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje });
      }
    });
  }

  function salir() {
    iniciar(async () => {
      await cerrarSesion();
      router.replace("/acceso?aviso=salida");
      router.refresh();
    });
  }

  return (
    <div className="pila">
      <form className="panel pila" onSubmit={guardar} noValidate>
        <div className="rejilla-2">
          <Campo etiqueta="Nombre" name="nombre" value={v.nombre} readOnly disabled />
          <Campo etiqueta="Correo" name="correo" value={v.correo} readOnly disabled />
          <Campo
            etiqueta="Título profesional"
            name="tituloProfesional"
            value={v.tituloProfesional}
            onChange={cambio("tituloProfesional")}
            maxLength={MAXIMO_TITULO_PROFESIONAL}
            placeholder="Magíster en Ingeniería"
            errores={errores.tituloProfesional}
          />
          <Campo
            etiqueta="Área de investigación"
            name="areaInvestigacion"
            value={v.areaInvestigacion}
            onChange={cambio("areaInvestigacion")}
            maxLength={MAXIMO_AREA_INVESTIGACION}
            errores={errores.areaInvestigacion}
          />
          <div className="ancho-completo">
            <Campo
              etiqueta="Institución"
              name="institucion"
              value={v.institucion}
              onChange={cambio("institucion")}
              maxLength={MAXIMO_INSTITUCION}
              placeholder="Institución Universitaria Antonio José Camacho"
              errores={errores.institucion}
            />
          </div>
          <div className="campo ancho-completo">
            <label htmlFor="campo-resumen">Resumen</label>
            <textarea
              id="campo-resumen"
              className="entrada"
              value={v.resumen}
              onChange={cambio("resumen")}
              maxLength={MAXIMO_RESUMEN}
              rows={5}
              aria-invalid={errores.resumen ? true : undefined}
            />
            <span className="ayuda">
              {v.resumen.length}/{MAXIMO_RESUMEN}
            </span>
            {errores.resumen ? <span className="error-campo">{errores.resumen.join(" ")}</span> : null}
          </div>
        </div>
        {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
        <div className="fila" style={{ justifyContent: "flex-end" }}>
          <button type="submit" className="btn btn-primario" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar perfil"}
          </button>
        </div>
      </form>
      <section className="panel fila entre">
        <div>
          <b>Cerrar sesión</b>
          <p className="sutil">Sal de Trayecta en este dispositivo.</p>
        </div>
        <button type="button" className="btn btn-peligro" onClick={salir} disabled={pendiente}>
          Cerrar sesión
        </button>
      </section>
    </div>
  );
}
