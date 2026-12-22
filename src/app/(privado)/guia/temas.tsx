"use client";

import { useState } from "react";

import { Icono } from "@/components/iconos";
import { Selector } from "@/components/tarjeta";

import { DesdeCero } from "./desde-cero";
import { Explorador } from "./explorador";
import { Recorrido } from "./recorrido";

type Tema = "trayecta" | "cvlac";

export function Temas({ tema: inicial, paso }: { tema: Tema; paso: string | null }) {
  const [tema, setTema] = useState<Tema>(inicial);
  return (
    <>
      <div className="guia-temas">
        <Selector<Tema>
          etiqueta="Qué quieres aprender"
          valor={tema}
          onCambio={(t) => {
            setTema(t);
            window.history.replaceState(null, "", t === "cvlac" ? "/guia?tema=cvlac" : "/guia");
          }}
          opciones={[
            { valor: "trayecta", nombre: "Usar Trayecta" },
            { valor: "cvlac", nombre: "CvLAC desde cero" },
          ]}
        />
        <a href="/manual-de-uso.pdf" target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-sm">
          <Icono nombre="archivo" tamano={17} />
          Manual en PDF
        </a>
      </div>
      {tema === "cvlac" ? (
        <DesdeCero />
      ) : (
        <>
          <Recorrido inicial={paso} />
          <Explorador />
        </>
      )}
    </>
  );
}
