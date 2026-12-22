"use client";

import { useState } from "react";

import { Icono } from "@/components/iconos";
import type { Mensaje } from "@/components/tarjeta";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { BotonMarcador } from "./boton-marcador";
import { AgregarExtension } from "./agregar-extension";
import { useExtension } from "./extension";
import { CLASE, useBot } from "./usar-bot";

/** El bot en poco espacio: al lado de lo que se copia y dentro de una respuesta. */
export function BotCompacto({
  registros,
  todos,
  evidencias,
  marcador,
  alReportar,
  alTerminar,
}: {
  registros: RegistroVista[];
  todos: RegistroVista[];
  evidencias: EvidenciaVista[];
  marcador: string;
  alReportar: (r: RegistroVista[]) => void;
  alTerminar: (texto: string) => void;
}) {
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const bot = useBot({ registros, todos, evidencias, alReportar, avisar: (m) => (m.tipo === "ok" ? alTerminar(m.texto) : setMensaje(m)) });
  const { agregar } = useExtension();
  const elegidos = bot.porLlevar.filter((r) => bot.elegidos.includes(r.id));
  const varios = bot.lista.length > 1;
  const avisos = varios ? [] : (bot.lista[0]?.avisos ?? []);
  const n = bot.seleccion.length;

  return (
    <div className="bot">
      {varios ? (
        <ul className="bot-lista">
          {bot.lista.map((e) => (
            <li key={e.id}>
              <label>
                <input type="checkbox" checked={bot.elegidos.includes(e.id)} onChange={() => bot.alternar(e.id)} />
                <span>
                  <b>{e.titulo}</b>
                  <small data-tono={e.avisos.length ? "falta" : undefined}>{e.avisos[0] ?? CLASE[e.clase]}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : bot.lista[0] ? (
        <>
          <p className="bot-que">{QUE_HACE[bot.lista[0].clase]}</p>
          {avisos.length ? (
            <ul className="bot-avisos">
              {avisos.slice(0, 3).map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
      {bot.extension || bot.boton === "comprobado" ? null : agregar && bot.boton === "no" ? (
        <AgregarExtension agregar={agregar} />
      ) : null}
      {bot.extension || bot.boton === "comprobado" ? null : <BotonMarcador marcador={marcador} boton={bot.boton} recordar={bot.recordar} />}
      {bot.preparado ? (
        <p className="bot-paso" role="status">
          {bot.extension
            ? "El bot ya está en CvLAC. Inicia sesión allá y sigue solo."
            : "Falta un paso: en CvLAC, toca «Llenar con Trayecta» en tu barra. Deja esta pestaña abierta: de aquí toma tu lista y tus PDF."}
        </p>
      ) : null}
      {mensaje ? (
        <p role="alert" className="error-campo">
          {mensaje.texto}
        </p>
      ) : null}
      <div className="charla-acciones">
        <button type="button" className={`btn btn-sm ${bot.preparado ? "btn-secundario" : "btn-primario"}`} onClick={bot.llevar} disabled={bot.ocupado || !n}>
          {bot.preparado ? "Ir a CvLAC" : n === 1 ? "Llevar a CvLAC con el bot" : `Llevar ${n} a CvLAC`}
          <Icono nombre="abrir" tamano={15} />
        </button>
        {bot.preparado || bot.porConfirmar.length ? (
          <button type="button" className="btn btn-primario btn-sm" disabled={bot.ocupado || !elegidos.length} onClick={() => bot.confirmar(bot.porConfirmar.length ? bot.porConfirmar : elegidos)}>
            {bot.ocupado ? "Guardando…" : bot.porConfirmar.length ? `Marcar ${bot.porConfirmar.length === 1 ? "el que quedó" : `los ${bot.porConfirmar.length} que quedaron`}` : "Ya lo guardé en CvLAC"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

const QUE_HACE = {
  evento: "Busca si ya existe, llena el evento con tu presentación y agrega a los demás integrantes.",
  articulo: "Busca si ya existe y llena el formulario.",
  web: "Busca si ya existe, llena los textos y adjunta tus dos PDF.",
  guiado: "Te señala dónde va y pone cada dato en el campo que toques.",
} as const;
