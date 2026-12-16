"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { leerOpcion, type OpcionRegistro } from "@/components/registros/ligados";
import { SelectorRegistro } from "@/components/registros/selector-registro";
import { Aviso } from "@/components/ui";
import type { TipoRegistro } from "@/features/comun/registros";
import { MAXIMO_POR_REGISTRO } from "@/features/evidencias/tipos";

import { ACEPTA } from "./archivo";
import { subirEvidencia } from "./subir";

interface Subida {
  clave: string;
  nombre: string;
  estado: "esperando" | "subiendo" | "lista" | "error";
  progreso: number;
  mensaje?: string;
}

/**
 * Elegir o soltar archivos y subirlos uno tras otro a un registro. Con
 * `registro`, el registro es fijo (panel de un registro); con `opciones`, se
 * elige de la lista. Los topes y el contenido los comprueba el servidor.
 */
export function SubirEvidencias({
  registro,
  opciones = [],
}: {
  registro?: { tipo: TipoRegistro; id: string };
  opciones?: OpcionRegistro[];
}) {
  const router = useRouter();
  const idEntrada = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [elegido, setElegido] = useState("");
  const [errorRegistro, setErrorRegistro] = useState<string[] | undefined>();
  const [encima, setEncima] = useState(false);
  const [subidas, setSubidas] = useState<Subida[]>([]);
  const ocupado = subidas.some((s) => s.estado === "esperando" || s.estado === "subiendo");

  const destino = (): { tipo: TipoRegistro; id: string } | null => {
    if (registro) return registro;
    const o = leerOpcion(elegido);
    return o ? { tipo: o.registroTipo, id: o.registroId } : null;
  };

  async function subir(archivos: File[]) {
    if (!archivos.length || ocupado) return;
    const a = destino();
    if (!a) {
      // Sin vaciarlo, elegir otra vez el mismo archivo no avisaría del cambio.
      if (entrada.current) entrada.current.value = "";
      setErrorRegistro(["Elige primero el registro que respalda el archivo."]);
      document.getElementById("campo-registro-evidencia")?.focus();
      return;
    }
    setErrorRegistro(undefined);
    const lote = archivos.map((f, i) => ({ clave: `${Date.now()}-${i}`, nombre: f.name, estado: "esperando" as const, progreso: 0 }));
    setSubidas(lote);
    const cambiar = (clave: string, cambio: Partial<Subida>) =>
      setSubidas((actuales) => actuales.map((s) => (s.clave === clave ? { ...s, ...cambio } : s)));

    for (const [i, archivo] of archivos.entries()) {
      const { clave } = lote[i]!;
      cambiar(clave, { estado: "subiendo" });
      const r = await subirEvidencia(archivo, a, (progreso) => cambiar(clave, { progreso }));
      cambiar(clave, r.ok ? { estado: "lista", progreso: 1 } : { estado: "error", mensaje: r.mensaje });
    }
    if (entrada.current) entrada.current.value = "";
    router.refresh();
  }

  return (
    <div className="pila" style={{ gap: 10 }}>
      {registro || opciones.length === 0 ? null : (
        <SelectorRegistro
          id="campo-registro-evidencia"
          opciones={opciones}
          valor={elegido}
          poner={(v) => {
            setElegido(v);
            setErrorRegistro(undefined);
          }}
          etiqueta="¿Qué registro respalda?"
          vacio="Elige un registro"
          errores={errorRegistro}
          required
        />
      )}
      {!registro && opciones.length === 0 ? (
        <Aviso tipo="info">Primero registra una publicación o algo de tu trayectoria: cada evidencia pertenece a un registro.</Aviso>
      ) : (
        <label
          htmlFor={idEntrada}
          className="soltar"
          data-encima={encima || undefined}
          aria-disabled={ocupado || undefined}
          onDragOver={(e) => {
            e.preventDefault();
            setEncima(true);
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={(e) => {
            e.preventDefault();
            setEncima(false);
            void subir([...e.dataTransfer.files]);
          }}
        >
          <b>{ocupado ? "Subiendo…" : "Arrastra aquí o elige archivos"}</b>
          <span className="sutil">PDF, JPG o PNG de hasta 5 MB · {MAXIMO_POR_REGISTRO} por registro</span>
          <input
            ref={entrada}
            id={idEntrada}
            type="file"
            accept={ACEPTA}
            multiple
            className="sr-only"
            disabled={ocupado}
            onChange={(e) => void subir([...(e.target.files ?? [])])}
          />
        </label>
      )}
      {subidas.length ? (
        <ul className="subidas" aria-live="polite">
          {subidas.map((s) => (
            <li key={s.clave} data-estado={s.estado}>
              <span className="evi-nombre">{s.nombre}</span>
              {s.estado === "error" ? (
                <span className="error-campo">{s.mensaje}</span>
              ) : s.estado === "lista" ? (
                <span className="sutil">Subida ✓</span>
              ) : (
                <span className="progreso" role="progressbar" aria-label={`Subiendo ${s.nombre}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.progreso * 100)}>
                  <span style={{ width: `${Math.round(s.progreso * 100)}%` }} />
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
