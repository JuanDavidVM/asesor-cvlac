"use client";

import Link from "next/link";
import { useState } from "react";

import { Selector } from "@/components/tarjeta";
import { caminoDe, FUENTE, siguienteNivel, type Nivel } from "@/features/grupos/minciencias";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { esperaSoporte } from "@/features/registros/catalogo";

import { Icono } from "./iconos";
import { Requisitos } from "./requisitos";

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Lo que la persona puede terminar ya, y qué pide MinCiencias para reconocerla como investigadora. */
export function Fortalecer({ registros, hoy }: { registros: RegistroVista[]; hoy: string }) {
  const niveles = caminoDe(registros, Number(hoy.slice(0, 4)));
  const siguiente = siguienteNivel(niveles);
  const [ver, setVer] = useState<Nivel["clave"]>(siguiente.clave);
  const nivel = niveles.find((n) => n.clave === ver)!;
  const productos = registros.filter((x) => x.familia !== "per");
  const amedias = productos.filter((x) => x.estado === "pendiente").length;
  const listos = productos.filter((x) => x.estado === "preparado" || x.estado === "actualizar").length;
  const sinSoporte = registros.filter((x) => esperaSoporte(x)).length;
  const pasos = [
    listos && { clave: "llevar", icono: "cvlac", titulo: `Lleva a CvLAC ${cuantos(listos, "producto que ya está listo", "productos que ya están listos")}`, href: "/copiar" },
    amedias && { clave: "completar", icono: "editar", titulo: `Completa ${cuantos(amedias, "producto a medias", "productos a medias")}`, href: "/registros?estado=pendiente" },
    sinSoporte && { clave: "soporte", icono: "subir", titulo: `Adjunta el soporte de ${cuantos(sinSoporte, "registro", "registros")}`, href: "/registros?vista=soportes" },
  ].filter((x) => x !== 0);

  return (
    <section className="reforzar" aria-labelledby="fortalecer">
      <h2 id="fortalecer">Cómo fortalecer tu perfil</h2>
      {pasos.length ? (
        <ul className="fortalecer-pasos">
          {pasos.map((p) => (
            <li key={p.clave}>
              <Link href={p.href}>
                <Icono nombre={p.icono} tamano={20} />
                {p.titulo}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="camino">
        <div className="camino-cabeza">
          <h3>Lo que pide MinCiencias</h3>
          <Selector<Nivel["clave"]>
            etiqueta="Reconocimiento"
            valor={ver}
            onCambio={setVer}
            opciones={[
              { valor: "junior", nombre: "Junior" },
              { valor: "asociado", nombre: "Asociado" },
              { valor: "senior", nombre: "Sénior" },
            ]}
          />
        </div>
        <Requisitos lista={nivel.requisitos} />
        {ver === "junior" ? <p className="sutil">Hay otro camino: haber terminado el doctorado hace 3 años o menos, estar en un grupo y participar en uno de sus proyectos.</p> : null}
        <p className="sutil">
          Solo cuenta lo que ya está en CvLAC. Requisitos del{" "}
          <a href={FUENTE.url} target="_blank" rel="noopener noreferrer">
            {FUENTE.nombre}
          </a>
          . La próxima convocatoria puede cambiarlos.
        </p>
      </div>
    </section>
  );
}
