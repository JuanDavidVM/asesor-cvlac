"use client";

import Link from "next/link";
import { Fragment, useState } from "react";

import { Icono } from "@/components/iconos";
import { Selector } from "@/components/tarjeta";
import { FAMILIAS, TIPOS } from "@/features/registros/catalogo";

/** Qué pide cada producto, leído del mismo catálogo que usa la app. */
export function Explorador() {
  const [familia, setFamilia] = useState<string>(FAMILIAS[0]!.clave);
  const tipos = TIPOS.filter((t) => t.familia === familia);
  const [clave, setClave] = useState<string>(tipos[0]!.clave);
  const tipo = tipos.find((t) => t.clave === clave) ?? tipos[0]!;
  return (
    <section className="explorador" aria-labelledby="explorador-titulo">
      <h2 id="explorador-titulo">¿Qué pide cada producto?</h2>
      <div className="desplazable">
        <Selector etiqueta="Familia" valor={familia} onCambio={setFamilia} opciones={FAMILIAS.map((f) => ({ valor: f.clave as string, nombre: f.nombre }))} />
      </div>
      <div className="explorador-cuerpo">
        <div className="explorador-tipos">
          {tipos.map((t) => (
            <button key={t.clave} type="button" aria-pressed={t.clave === tipo.clave} onClick={() => setClave(t.clave)}>
              <Icono nombre={t.clave} />
              {t.nombre}
            </button>
          ))}
        </div>
        <div className="explorador-ficha" key={tipo.clave} aria-live="polite">
          <p className="ruta-cvlac">
            {tipo.rutaCvlac.split("›").map((t, i) => (
              <Fragment key={t}>
                {i ? <Icono nombre="seguir" tamano={14} /> : null}
                {t.trim()}
              </Fragment>
            ))}
          </p>
          <ul>
            {tipo.campos
              .filter((c) => c.requerido)
              .map((c) => (
                <li key={c.clave}>{c.etiqueta}</li>
              ))}
            {tipo.requiereSoporte ? (
              <li data-soporte>
                <Icono nombre="archivo" tamano={18} />
                Un soporte
              </li>
            ) : null}
          </ul>
          <Link href={`/registros/nuevo?tipo=${tipo.clave}`} className="btn btn-secundario">
            Agregar
          </Link>
        </div>
      </div>
      <p className="sutil">El menú de CvLAC puede cambiar de nombre. Si algo no coincide, avísanos.</p>
    </section>
  );
}
