"use client";

import Link from "next/link";
import { useState } from "react";

import { Icono } from "@/components/iconos";

interface Escena {
  hecho: boolean;
  hacer: () => void;
}

const PASOS = [
  { clave: "registrar", icono: "mas", nombre: "Registrar", frase: "Elige qué hiciste y escribe el título. Eso basta para guardarlo.", gesto: "Toca «Artículo»", bien: "Registrado. Lo demás lo completas después", ir: "/registros/nuevo", boton: "Agregar un registro", Dibujo: Registrar },
  { clave: "completar", icono: "editar", nombre: "Completar", frase: "Lo que falta se ve en ámbar. Al llenarlo, desaparece.", gesto: "Toca el campo ámbar", bien: "Completo: ya no hay nada en ámbar", ir: "/registros?estado=pendiente", boton: "Ver qué me falta", Dibujo: Completar },
  { clave: "adjuntar", icono: "archivo", nombre: "Adjuntar", frase: "Cada registro tiene su carpeta. Suelta ahí el certificado o tómale una foto.", gesto: "Toca el certificado", bien: "Guardado junto a su registro", ir: "/registros?vista=soportes", boton: "Abrir mis carpetas", Dibujo: Adjuntar },
  { clave: "copiar", icono: "copiar", nombre: "Copiar", frase: "Toca un dato para copiarlo y pégalo en CvLAC. Van en el mismo orden.", gesto: "Toca los tres datos", bien: "Todo está del otro lado", ir: "/copiar", boton: "Llevar a CvLAC", Dibujo: Copiar },
  { clave: "reportar", icono: "listo", nombre: "Reportar", frase: "Cuando lo veas guardado en CvLAC, dilo aquí. Si luego cambia, te avisamos.", gesto: "Toca «Ya está en CvLAC»", bien: "Reportado y en tu historial", ir: "/copiar", boton: "Llevar a CvLAC", Dibujo: Reportar },
] as const;

/** Las cinco escenas. En cada una la persona hace el mismo gesto que haría en la app. */
export function Recorrido({ inicial }: { inicial: string | null }) {
  const [i, setI] = useState(() => Math.max(0, PASOS.findIndex((p) => p.clave === inicial)));
  const [hecho, setHecho] = useState(false);
  const paso = PASOS[i]!;
  const ir = (n: number) => {
    setI(n);
    setHecho(false);
  };
  return (
    <section className="guia" aria-label="Recorrido">
      <nav className="guia-pasos" aria-label="Pasos">
        {PASOS.map((p, n) => (
          <button key={p.clave} type="button" aria-current={n === i ? "step" : undefined} data-pasado={n < i || undefined} onClick={() => ir(n)}>
            <span>
              <Icono nombre={p.icono} />
            </span>
            {p.nombre}
          </button>
        ))}
      </nav>
      <div className="guia-escena" key={paso.clave}>
        <div className="guia-dibujo">
          <paso.Dibujo hecho={hecho} hacer={() => setHecho(true)} />
          <p className="guia-gesto" data-hecho={hecho || undefined} aria-live="polite">
            <Icono nombre={hecho ? "listo" : "tocar"} tamano={18} />
            {hecho ? paso.bien : paso.gesto}
          </p>
        </div>
        <div className="guia-texto">
          <h1>{paso.nombre}</h1>
          <p>{paso.frase}</p>
          <div className="fila">
            {i < PASOS.length - 1 ? (
              <button type="button" className={`btn ${hecho ? "btn-primario" : "btn-secundario"}`} onClick={() => ir(i + 1)}>
                Siguiente
              </button>
            ) : null}
            <Link href={paso.ir} className={`btn ${i === PASOS.length - 1 ? "btn-primario" : "btn-fantasma"}`}>
              {paso.boton}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Registrar({ hecho, hacer }: Escena) {
  if (hecho)
    return (
      <div className="g-hoja">
        <div className="g-fila">
          <span className="ficha-icono">
            <Icono nombre="art" />
          </span>
          <span>
            <b className="g-escribe">Alertas tempranas en el aula</b>
            <small>Artículo</small>
          </span>
        </div>
      </div>
    );
  return (
    <div className="g-opciones">
      {[
        ["art", "Artículo"],
        ["pon", "Ponencia"],
        ["proy", "Proyecto"],
        ["soft", "Software"],
      ].map(([icono, nombre]) => (
        <button key={icono} type="button" onClick={hacer} data-guia={icono === "art" || undefined}>
          <Icono nombre={icono!} tamano={28} />
          {nombre}
        </button>
      ))}
    </div>
  );
}

function Completar({ hecho, hacer }: Escena) {
  return (
    <div className="g-hoja">
      {[
        ["Título", "Alertas tempranas en el aula"],
        ["Revista", "Sapientía"],
      ].map(([k, v]) => (
        <div className="g-campo" key={k}>
          <small>{k}</small>
          <span>{v}</span>
        </div>
      ))}
      <button type="button" className="g-campo" data-falta={!hecho || undefined} onClick={hacer}>
        <small>ISSN</small>
        <span>{hecho ? <span className="g-escribe">2805-9204</span> : "Falta"}</span>
      </button>
    </div>
  );
}

function Adjuntar({ hecho, hacer }: Escena) {
  return (
    <div className="g-adjuntar" data-hecho={hecho || undefined}>
      <button type="button" className="g-papel" onClick={hacer} disabled={hecho} aria-label="Guardar certificado.pdf en la carpeta">
        <Icono nombre="archivo" tamano={26} />
        <small>certificado.pdf</small>
      </button>
      <span className="carpeta" data-vacia={!hecho}>
        <span className="carpeta-dibujo">
          {hecho ? <i /> : null}
          <span className="carpeta-tapa">
            <Icono nombre="pon" tamano={26} />
          </span>
        </span>
      </span>
    </div>
  );
}

const DATOS = [
  ["Título", "Alertas tempranas en el aula"],
  ["Revista", "Sapientía"],
  ["ISSN", "2805-9204"],
];

function Copiar({ hacer }: Escena) {
  const [listos, setListos] = useState<string[]>([]);
  function copiar(k: string) {
    const n = listos.includes(k) ? listos : [...listos, k];
    setListos(n);
    if (n.length === DATOS.length) hacer();
  }
  return (
    <div className="g-copiar">
      <div className="g-hoja">
        {DATOS.map(([k, v]) => (
          <button key={k} type="button" className="g-campo" onClick={() => copiar(k!)} aria-label={`Copiar ${k}`}>
            <small>{k}</small>
            <span>{v}</span>
            <Icono nombre={listos.includes(k!) ? "listo" : "copiar"} tamano={18} />
          </button>
        ))}
      </div>
      <div className="g-cvlac" aria-hidden="true">
        {DATOS.map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <span data-lleno={listos.includes(k!) || undefined}>{listos.includes(k!) ? v : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Reportar({ hecho, hacer }: Escena) {
  return (
    <div className="g-hoja">
      <div className="g-fila">
        <span className="ficha-icono">
          <Icono nombre="art" />
        </span>
        <span>
          <b>Alertas tempranas en el aula</b>
          <small>Artículo</small>
        </span>
      </div>
      <button type="button" className="g-reportar" data-hecho={hecho || undefined} onClick={hacer} disabled={hecho}>
        {hecho ? <Icono nombre="listo" /> : null}
        {hecho ? "En CvLAC" : "Ya está en CvLAC"}
      </button>
    </div>
  );
}
