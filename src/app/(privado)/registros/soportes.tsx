"use client";

import { useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import type { Mensaje } from "@/components/tarjeta";
import { pesoLegible } from "@/components/ui";
import { borrarEvidencia, moverEvidencia } from "@/features/evidencias/vista";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { tipoPorClave } from "@/features/registros/catalogo";

import { Soltar } from "./soltar";
import type { Avance } from "./subir";

/** Una carpeta por registro. Al señalarla se entreabre; al tocarla muestra sus archivos. */
export function Soportes({
  registros,
  todos,
  evidencias,
  verInicial,
  carpetaInicial,
  subir,
  onMensaje,
  onAbrir,
  onVinculada,
  onEliminada,
}: {
  registros: RegistroVista[];
  todos: RegistroVista[];
  evidencias: EvidenciaVista[];
  verInicial: string | null;
  carpetaInicial: string | null;
  subir: (archivos: FileList | File[] | null, registro: RegistroVista, avance?: Avance) => Promise<EvidenciaVista[]>;
  onMensaje: (m: Mensaje) => void;
  onAbrir: (registroId: string) => void;
  onVinculada: (nueva: EvidenciaVista, anterior: string) => void;
  onEliminada: (e: EvidenciaVista) => void;
}) {
  const inicial = evidencias.find((e) => e.id === verInicial);
  const [carpeta, setCarpeta] = useState<string | null>(inicial?.registroId ?? carpetaInicial);
  const [ver, setVer] = useState<string | null>(inicial?.id ?? null);
  const orden = registros
    .filter((r) => r.clase !== "linea" && (tipoPorClave(r.tipo)?.requiereSoporte || r.evidencias))
    .sort((a, b) => Number(a.evidencias > 0) - Number(b.evidencias > 0));
  const deCarpeta = evidencias.filter((e) => e.registroId === carpeta);
  const registro = todos.find((r) => r.id === carpeta);

  return (
    <>
      <div className="carpetas">
        {orden.map((r) => (
          <Carpeta
            key={r.id}
            titulo={r.titulo}
            linea={r.evidencias ? cuenta(r.evidencias) : "Falta el soporte"}
            falta={!r.evidencias}
            icono={r.tipo}
            cuantos={r.evidencias}
            abrir={() => setCarpeta(r.id)}
            soltar={(f) => void subir(f, r)}
          />
        ))}
      </div>

      {carpeta && registro ? (
        <VisorCarpeta
          key={carpeta}
          titulo={registro.titulo}
          archivos={deCarpeta}
          registros={todos.filter((r) => r.clase !== "linea")}
          verId={ver}
          setVer={setVer}
          subir={(f, avance) => subir(f, registro, avance)}
          abrirRegistro={() => onAbrir(registro.id)}
          cerrar={() => {
            setCarpeta(null);
            setVer(null);
          }}
          onMensaje={onMensaje}
          onVinculada={onVinculada}
          onEliminada={onEliminada}
        />
      ) : null}
    </>
  );
}

const cuenta = (n: number) => `${n} ${n === 1 ? "archivo" : "archivos"}`;

function Carpeta({
  titulo,
  linea,
  falta = false,
  icono,
  cuantos,
  abrir,
  soltar,
}: {
  titulo: string;
  linea: string;
  falta?: boolean;
  icono: string;
  cuantos: number;
  abrir: () => void;
  soltar: (archivos: FileList) => void;
}) {
  const [encima, setEncima] = useState(false);
  return (
    <button
      type="button"
      className="carpeta"
      data-vacia={!cuantos}
      data-encima={encima}
      onClick={abrir}
      onDragOver={(e) => {
        e.preventDefault();
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => {
        e.preventDefault();
        setEncima(false);
        soltar(e.dataTransfer.files);
      }}
    >
      <span className="carpeta-dibujo" aria-hidden="true">
        {cuantos ? <i /> : null}
        {cuantos > 1 ? <i /> : null}
        <span className="carpeta-tapa">
          <Icono nombre={icono} tamano={26} />
        </span>
      </span>
      <span className="renglon-titulo">{titulo}</span>
      <span className="renglon-linea" data-tono={falta ? "falta" : undefined}>
        {linea}
      </span>
    </button>
  );
}

function VisorCarpeta({
  titulo,
  archivos,
  registros,
  verId,
  setVer,
  subir,
  abrirRegistro,
  cerrar,
  onMensaje,
  onVinculada,
  onEliminada,
}: {
  titulo: string;
  archivos: EvidenciaVista[];
  registros: RegistroVista[];
  verId: string | null;
  setVer: (id: string | null) => void;
  subir: (f: FileList, avance: Avance) => Promise<EvidenciaVista[]>;
  abrirRegistro: (() => void) | null;
  cerrar: () => void;
  onMensaje: (m: Mensaje) => void;
  onVinculada: (nueva: EvidenciaVista, anterior: string) => void;
  onEliminada: (e: EvidenciaVista) => void;
}) {
  const [confirmar, setConfirmar] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const actual = archivos.find((e) => e.id === verId) ?? archivos[0];

  function vincular(e: EvidenciaVista, registroId: string) {
    const destino = registros.find((x) => x.id === registroId);
    if (!destino) return;
    iniciar(async () => {
      const r = await moverEvidencia(e.id, destino);
      if (!r.ok) return onMensaje({ tipo: "error", texto: r.mensaje });
      onVinculada(r.datos.evidencia, e.registroId);
      onMensaje({ tipo: "ok", texto: "El soporte cambió de registro." });
    });
  }

  function borrar(e: EvidenciaVista) {
    iniciar(async () => {
      const r = await borrarEvidencia(e.id);
      if (!r.ok) return onMensaje({ tipo: "error", texto: r.mensaje });
      setConfirmar(false);
      onEliminada(e);
      onMensaje({ tipo: "ok", texto: "Soporte eliminado." });
    });
  }

  return (
    <Lamina titulo={titulo} cerrar={cerrar} ancha>
      {actual ? (
        <>
          <VistaArchivo evidencia={actual} />
          <div className="bloque-cabeza" style={{ marginTop: 12 }}>
            <div style={{ minWidth: 0 }}>
              <b className="recorte">{actual.nombre}</b>
              <span className="sutil">{pesoLegible(actual.tamano)}</span>
            </div>
            <div className="fila" style={{ flexWrap: "nowrap", gap: 0 }}>
              <a href={`/api/evidencias/${actual.id}`} className="boton-icono" download aria-label="Descargar" title="Descargar">
                <Icono nombre="bajar" />
              </a>
              <button type="button" className="boton-icono" onClick={() => setConfirmar(true)} aria-label="Eliminar soporte" title="Eliminar">
                <Icono nombre="borrar" />
              </button>
            </div>
          </div>
          {confirmar ? (
            <div className="fila" role="alert" style={{ marginBottom: 16 }}>
              <span>¿Eliminar este archivo? No se puede recuperar.</span>
              <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setConfirmar(false)}>
                Conservar
              </button>
              <button type="button" className="btn btn-peligro btn-sm" onClick={() => borrar(actual)} disabled={pendiente}>
                Eliminar
              </button>
            </div>
          ) : null}
          <div className="campo" style={{ marginBottom: 20 }}>
            <label htmlFor="vinculo">Respalda el registro</label>
            <select id="vinculo" className="entrada" value={actual.registroId} onChange={(e) => vincular(actual, e.target.value)} disabled={pendiente}>
              {registros.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titulo.slice(0, 80)}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : null}
      {archivos.length > 1 ? (
        <ul className="adjuntos" style={{ marginBottom: 16 }}>
          {archivos.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                className="adjunto"
                aria-current={e.id === actual?.id}
                onClick={() => {
                  setVer(e.id);
                  setConfirmar(false);
                }}
              >
                <Icono nombre={e.tipoMime === "application/pdf" ? "archivo" : "imagen"} />
                <span className="recorte">{e.nombre}</span>
                {e.id === actual?.id ? <Icono nombre="listo" tamano={18} /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Soltar texto={archivos.length ? "Agregar otro archivo" : "Suelta un PDF o una foto, o elígelo"} onArchivos={subir} />
      {abrirRegistro ? (
        <div className="paso-pie">
          <button type="button" className="btn btn-secundario" onClick={abrirRegistro}>
            Abrir registro
          </button>
        </div>
      ) : null}
    </Lamina>
  );
}

export function VistaArchivo({ evidencia: e }: { evidencia: EvidenciaVista }) {
  const url = `/api/evidencias/${e.id}?ver=1`;
  if (e.tipoMime === "application/pdf") return <iframe key={e.id} className="visor-archivo" src={`${url}#toolbar=0&view=FitH`} title={`Vista previa de ${e.nombre}`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="visor-archivo" src={url} alt={`Vista previa de ${e.nombre}`} />;
}
