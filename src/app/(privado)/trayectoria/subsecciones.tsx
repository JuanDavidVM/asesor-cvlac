"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SECCIONES_TRAYECTORIA } from "./secciones";

const ENLACES = [{ href: "/trayectoria", nombre: "Resumen" }, ...SECCIONES_TRAYECTORIA];

export function Subsecciones() {
  const ruta = usePathname();
  const activa = (href: string) => ruta === href || (href !== "/trayectoria" && ruta.startsWith(`${href}/`));
  return (
    <nav aria-label="Secciones de la trayectoria" className="subsecciones">
      {ENLACES.map((s) => (
        <Link key={s.href} href={s.href} className="subseccion" aria-current={activa(s.href) ? "page" : undefined}>
          {s.nombre}
        </Link>
      ))}
    </nav>
  );
}
