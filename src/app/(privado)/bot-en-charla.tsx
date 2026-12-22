"use client";

import { useEffect, useState } from "react";

import { Icono } from "@/components/iconos";
import { listarEvidencias, type EvidenciaVista } from "@/features/evidencias/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { BotCompacto } from "./copiar/bot-compacto";

/** El bot de CvLAC dentro de una respuesta: elegir, llevar y confirmar sin cambiar de pantalla. */
export function BotEnCharla({ ids, todos, alReportar }: { ids: string[]; todos: RegistroVista[]; alReportar: (r: RegistroVista[]) => void }) {
  const [evidencias, setEvidencias] = useState<EvidenciaVista[]>([]);
  const [marcador, setMarcador] = useState("");
  const [hecho, setHecho] = useState<string | null>(null);
  // Se fija al aparecer: marcar uno no debe hacer desaparecer los demás.
  const [registros] = useState(() => todos.filter((r) => ids.includes(r.id)));

  useEffect(() => {
    let vigente = true;
    // El botón pesa: se pide solo cuando alguien usa el bot.
    void import("@/features/cvlac/marcador.generado").then((m) => vigente && setMarcador(m.MARCADOR));
    void listarEvidencias().then((r) => vigente && r.ok && setEvidencias(r.datos.evidencias));
    return () => {
      vigente = false;
    };
  }, []);

  if (hecho) {
    return (
      <p className="bot-hecho" role="status">
        <Icono nombre="listo" tamano={18} />
        {hecho}
      </p>
    );
  }
  return <BotCompacto registros={registros} todos={todos} evidencias={evidencias} marcador={marcador} alReportar={alReportar} alTerminar={setHecho} />;
}
