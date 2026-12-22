"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icono } from "@/components/iconos";
import { Marca } from "@/components/ui";

const TITULARES: Record<string, string> = {
  "/acceso": "Retoma donde lo dejaste.",
  "/crear-cuenta": "Empieza por lo último que hiciste.",
  "/recuperar": "Tus registros siguen aquí.",
  "/verificar-correo": "Falta un paso.",
};
/** Registros ficticios: solo muestran qué hace Trayecta. */
const FICHAS = [
  { icono: "art", titulo: "Alertas tempranas en primer semestre", estado: "En CvLAC", clase: "hecho" },
  { icono: "pon", titulo: "Semilleros que enseñan", estado: "Listo para CvLAC", clase: "listo" },
  { icono: "proy", titulo: "Observatorio de empleabilidad", estado: "Falta tu rol", clase: "falta" },
];

export function Panel() {
  const ruta = usePathname();
  return (
    <aside className="acceso-visual" aria-label="Trayecta">
      <Link href="/" className="acceso-logo">
        <Marca tamano={32} claro />
        trayecta
      </Link>
      <div className="acceso-fichas" aria-hidden="true">
        {FICHAS.map((f, i) => (
          <div key={f.icono} style={{ animationDelay: `${0.25 + i * 0.16}s` }}>
            <span>
              <Icono nombre={f.icono} />
            </span>
            <b>{f.titulo}</b>
            <em data-clase={f.clase}>{f.estado}</em>
          </div>
        ))}
      </div>
      <div className="acceso-lema">
        <p>{TITULARES[ruta] ?? TITULARES["/acceso"]}</p>
        <span>Unicamacho, Decanatura Asociada de Investigaciones</span>
      </div>
    </aside>
  );
}
