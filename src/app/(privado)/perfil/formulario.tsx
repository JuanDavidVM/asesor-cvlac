"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { enfocarPrimerError } from "@/components/registros/control-campo";
import { Aviso, CajaCampo, Campo } from "@/components/ui";
import type { Perfil } from "@/features/perfil/casos-de-uso";
import { actualizarPerfil } from "@/features/perfil/acciones";
import { ENLACES, TIPOS_ENLACE, type TipoEnlace } from "@/features/perfil/enlaces";
import {
  MAXIMO_APORTES,
  MAXIMO_AREA_INVESTIGACION,
  MAXIMO_INSTITUCION,
  MAXIMO_NOMBRE_CITACIONES,
  MAXIMO_RESUMEN,
  MAXIMO_TITULO_PROFESIONAL,
} from "@/features/perfil/limites";

type Textos = Record<
  "tituloProfesional" | "areaInvestigacion" | "institucion" | "resumen" | "nombreCitaciones" | "areas" | "aportes",
  string
>;

function inicial(perfil: Perfil): { textos: Textos; enlaces: Record<TipoEnlace, string> } {
  return {
    textos: {
      tituloProfesional: perfil.tituloProfesional ?? "",
      areaInvestigacion: perfil.areaInvestigacion ?? "",
      institucion: perfil.institucion ?? "",
      resumen: perfil.resumen ?? "",
      nombreCitaciones: perfil.nombreCitaciones ?? "",
      areas: perfil.areasConocimiento.join("\n"),
      aportes: perfil.aportes ?? "",
    },
    enlaces: Object.fromEntries(TIPOS_ENLACE.map((t) => [t, perfil.enlaces[t] ?? ""])) as Record<TipoEnlace, string>,
  };
}

/**
 * Datos generales de CvLAC. Se envía todo el formulario: el servidor deja igual
 * lo que no cambió y borra lo que quedó vacío, también en cada enlace.
 */
export function FormularioPerfil({ perfil }: { perfil: Perfil }) {
  const router = useRouter();
  const [{ textos, enlaces }, setDatos] = useState(() => inicial(perfil));
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [guardando, iniciar] = useTransition();

  const ponerTexto = (k: keyof Textos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDatos((d) => ({ ...d, textos: { ...d.textos, [k]: e.target.value } }));
  const ponerEnlace = (t: TipoEnlace) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos((d) => ({ ...d, enlaces: { ...d.enlaces, [t]: e.target.value } }));

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    iniciar(async () => {
      const r = await actualizarPerfil({
        tituloProfesional: textos.tituloProfesional,
        areaInvestigacion: textos.areaInvestigacion,
        institucion: textos.institucion,
        resumen: textos.resumen,
        nombreCitaciones: textos.nombreCitaciones,
        areasConocimiento: textos.areas.split("\n").map((l) => l.trim()).filter(Boolean),
        aportes: textos.aportes,
        enlaces,
      });
      if (r.ok) {
        setErrores({});
        setDatos(inicial(r.datos.perfil));
        setAviso({ tipo: "ok", texto: "Perfil guardado." });
        router.refresh();
      } else {
        setErrores(r.errores);
        setAviso({ tipo: "error", texto: Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje });
        enfocarPrimerError();
      }
    });
  }

  const grupo = (g: "red" | "identificador") => TIPOS_ENLACE.filter((t) => ENLACES[t].grupo === g);

  return (
    <form className="pila" onSubmit={guardar} noValidate>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

      <section className="panel pila" aria-labelledby="p-generales">
        <h2 id="p-generales" style={{ fontSize: 16 }}>
          Datos generales
        </h2>
        <div className="rejilla-2">
          <Campo etiqueta="Nombre" name="nombre" value={perfil.nombre} readOnly disabled />
          <Campo etiqueta="Correo" name="correo" value={perfil.correo} readOnly disabled />
          <div id="citaciones">
            <Campo
              etiqueta="Nombre en citaciones bibliográficas"
              name="nombreCitaciones"
              value={textos.nombreCitaciones}
              onChange={ponerTexto("nombreCitaciones")}
              maxLength={MAXIMO_NOMBRE_CITACIONES}
              ayuda="Como aparece en CvLAC, por ejemplo «GÓMEZ, A.»."
              errores={errores.nombreCitaciones}
            />
          </div>
          <Campo
            etiqueta="Título profesional"
            name="tituloProfesional"
            value={textos.tituloProfesional}
            onChange={ponerTexto("tituloProfesional")}
            maxLength={MAXIMO_TITULO_PROFESIONAL}
            errores={errores.tituloProfesional}
          />
          <Campo
            etiqueta="Institución"
            name="institucion"
            value={textos.institucion}
            onChange={ponerTexto("institucion")}
            maxLength={MAXIMO_INSTITUCION}
            errores={errores.institucion}
          />
          <Campo
            etiqueta="Área de investigación"
            name="areaInvestigacion"
            value={textos.areaInvestigacion}
            onChange={ponerTexto("areaInvestigacion")}
            maxLength={MAXIMO_AREA_INVESTIGACION}
            ayuda="Descripción libre."
            errores={errores.areaInvestigacion}
          />
          <div className="ancho-completo" id="areas">
            <CajaCampo
              etiqueta="Áreas de conocimiento"
              idCampo="campo-areasConocimiento"
              ayuda="Una por línea, en orden de relevancia, como en CvLAC."
              errores={errores.areasConocimiento}
            >
              {(describe) => (
                <textarea
                  id="campo-areasConocimiento"
                  className="entrada"
                  rows={3}
                  aria-describedby={describe}
                  value={textos.areas}
                  onChange={ponerTexto("areas")}
                />
              )}
            </CajaCampo>
          </div>
          <div className="ancho-completo">
            <CajaCampo etiqueta="Resumen" idCampo="campo-resumen" errores={errores.resumen}>
              {(describe) => (
                <textarea
                  id="campo-resumen"
                  className="entrada"
                  rows={4}
                  maxLength={MAXIMO_RESUMEN}
                  aria-describedby={describe}
                  value={textos.resumen}
                  onChange={ponerTexto("resumen")}
                />
              )}
            </CajaCampo>
          </div>
        </div>
      </section>

      <section className="panel pila" aria-labelledby="p-aportes" id="aportes">
        <div>
          <h2 id="p-aportes" style={{ fontSize: 16 }}>
            Aportes y contribuciones
          </h2>
          <p className="muted">
            Un solo texto, como en CvLAC: los principales aportes de tu investigación en el ámbito nacional e internacional.
          </p>
        </div>
        <CajaCampo
          etiqueta="Aportes y contribuciones"
          idCampo="campo-aportes"
          ayuda={`${textos.aportes.length} de ${MAXIMO_APORTES} caracteres.`}
          errores={errores.aportes}
        >
          {(describe) => (
            <textarea
              id="campo-aportes"
              className="entrada"
              rows={6}
              maxLength={MAXIMO_APORTES}
              aria-describedby={describe}
              value={textos.aportes}
              onChange={ponerTexto("aportes")}
            />
          )}
        </CajaCampo>
      </section>

      <section className="panel pila" aria-labelledby="p-enlaces" id="enlaces">
        <div>
          <h2 id="p-enlaces" style={{ fontSize: 16 }}>
            Redes académicas e identificadores de autor
          </h2>
          <p className="muted">Deja vacío lo que no uses. El ORCID puede ir como número o como enlace.</p>
        </div>
        {(["identificador", "red"] as const).map((g) => (
          <div key={g} className="rejilla-2">
            {grupo(g).map((t) => (
              <Campo
                key={t}
                etiqueta={ENLACES[t].etiqueta}
                name={`enlaces.${t}`}
                id={`campo-enlace-${t}`}
                value={enlaces[t]}
                onChange={ponerEnlace(t)}
                placeholder={t === "orcid" ? "0000-0000-0000-0000" : "https://"}
                errores={errores[`enlaces.${t}`]}
              />
            ))}
          </div>
        ))}
      </section>

      <div className="fila">
        <button className="btn btn-primario" type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar perfil"}
        </button>
      </div>
    </form>
  );
}
