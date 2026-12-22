"use client";

import { useRef, useState } from "react";

import { Icono } from "@/components/iconos";

import { MAXIMO_BYTES } from "@/features/evidencias/tipos";

import { FORMATOS_SOPORTE, type Avance } from "./subir";

/** Zona para soltar o elegir archivos. En celular, el selector ofrece la cámara. */
export function Soltar({ texto, onArchivos }: { texto: string; onArchivos: (archivos: FileList, avance: Avance) => Promise<unknown> }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [encima, setEncima] = useState(false);
  const [avance, setAvance] = useState<{ archivo: string; fraccion: number } | null>(null);
  const subiendo = avance !== null;
  async function recibir(archivos: FileList | null) {
    if (!archivos?.length || subiendo) return;
    setAvance({ archivo: archivos[0]!.name, fraccion: 0 });
    await onArchivos(archivos, (archivo, fraccion) => setAvance({ archivo, fraccion }));
    setAvance(null);
    if (entrada.current) entrada.current.value = "";
  }
  return (
    <>
      <button
        type="button"
        id="soltar-soporte"
        className="soltar-aqui"
        data-encima={encima}
        disabled={subiendo}
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEncima(false);
          void recibir(e.dataTransfer.files);
        }}
      >
        <Icono nombre="subir" />
        {avance ? (
          <span className="subiendo" role="progressbar" aria-label={`Subiendo ${avance.archivo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(avance.fraccion * 100)}>
            <span className="recorte">{avance.archivo}</span>
            <i style={{ transform: `scaleX(${avance.fraccion})` }} />
          </span>
        ) : (
          <span>
            {texto}
            <small>PDF, JPG o PNG de hasta {MAXIMO_BYTES / 1024 / 1024} MB</small>
          </span>
        )}
      </button>
      <input ref={entrada} type="file" multiple hidden accept={FORMATOS_SOPORTE} onChange={(e) => void recibir(e.target.files)} />
    </>
  );
}
