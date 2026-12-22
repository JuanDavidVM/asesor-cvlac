"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useInvestigacion } from "@/components/investigacion";
import { nombreCategoria } from "@/features/grupos/grupos";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { Icono } from "./iconos";

/** Tu grupo y cuánto de lo tuyo ya puede vincular en GrupLAC. En Inicio y en el perfil. */
export function MiGrupo({ clave, registros, abrir, children }: { clave: string; registros: RegistroVista[]; /** Sin esto, lleva al perfil. */ abrir?: () => void; children?: ReactNode }) {
  const g = useInvestigacion().grupo(clave);
  const productos = registros.filter((x) => x.familia !== "per");
  const enCvlac = productos.filter((x) => x.reportadoEn).length;
  const porLlevar = productos.length - enCvlac;
  const ficha = (
    <>
      <span aria-hidden="true">{g?.categoria ?? <Icono nombre="grupo" tamano={22} />}</span>
      <span>
        <b>{g?.nombre ?? clave}</b>
        <span>{g ? nombreCategoria(g.categoria) : "De otra institución"}</span>
      </span>
      <Icono nombre="seguir" tamano={18} />
    </>
  );
  return (
    <section className="perfil-tarjeta perfil-grupo" aria-labelledby="mi-grupo">
      <h2 id="mi-grupo">Mi grupo de investigación</h2>
      {clave ? (
        <>
          {abrir ? (
            <button type="button" className="perfil-grupo-ficha" onClick={abrir}>
              {ficha}
            </button>
          ) : (
            <Link href="/perfil?grupo=1" className="perfil-grupo-ficha">
              {ficha}
            </Link>
          )}
          <p className="sutil">
            {enCvlac ? `Puede vincular ${enCvlac === 1 ? "1 producto tuyo que ya está" : `${enCvlac} productos tuyos que ya están`} en CvLAC.` : "Podrá vincular tus productos cuando estén en CvLAC."}{" "}
            {porLlevar ? <Link href="/copiar">{porLlevar === 1 ? "Falta llevar 1" : `Faltan ${porLlevar} por llevar`}</Link> : null}
          </p>
          {children}
        </>
      ) : abrir ? (
        <button type="button" className="perfil-falta" onClick={abrir}>
          Elige tu grupo
        </button>
      ) : (
        <Link href="/perfil?grupo=1" className="perfil-falta">
          Elige tu grupo
        </Link>
      )}
    </section>
  );
}
