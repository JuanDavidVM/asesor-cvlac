"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { Icono } from "@/components/iconos";

const Lineas = ({ n }: { n: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} style={{ width: `${[100, 92, 97, 60][i % 4]}%` }} />
    ))}
  </>
);

/** Lo que hoy anda suelto. `x`, `y`: lugar en % de la mesa desde el centro; `d`: cuándo entra. */
const PAPELES: { clase: string; x: number; y: number; r: number; d: number; dentro: ReactNode }[] = [
  {
    clase: "articulo",
    x: -39,
    y: -20,
    r: -9,
    d: 0,
    dentro: (
      <>
        <b>Alertas tempranas en primer semestre</b>
        <div>
          <span>
            <Lineas n={7} />
          </span>
          <span>
            <Lineas n={7} />
          </span>
        </div>
        <small>articulo-v3-final.pdf</small>
      </>
    ),
  },
  {
    clase: "excel",
    x: -17,
    y: -27,
    r: 5,
    d: 0.3,
    dentro: (
      <>
        <table>
          <tbody>
            {[["Título", "Año", "ISSN"], ["Análisis de deserción", "2025", ""], ["Observatorio", "", ""], ["IA en la educación", "2026", ""]].map((f, i) => (
              <tr key={i}>
                {f.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <small>mi-produccion-2024.xlsx</small>
      </>
    ),
  },
  {
    clase: "correo",
    x: 14,
    y: -30,
    r: -4,
    d: 0.12,
    dentro: (
      <>
        <b>Decanatura de Investigaciones</b>
        <p>Recuerden tener el CvLAC actualizado antes de la convocatoria de medición.</p>
        <small>hace 3 semanas</small>
      </>
    ),
  },
  {
    clase: "certificado",
    x: 38,
    y: -14,
    r: 10,
    d: 0.42,
    dentro: (
      <>
        <small>Certifica que</small>
        <b>Ana Ficticia</b>
        <p>participó como ponente</p>
        <em />
      </>
    ),
  },
  {
    clase: "foto",
    x: -30,
    y: 19,
    r: 8,
    d: 0.52,
    dentro: (
      <>
        <span />
        <small>IMG_4471.jpg</small>
      </>
    ),
  },
  {
    clase: "nota",
    x: 31,
    y: 21,
    r: -7,
    d: 0.22,
    dentro: <p>¿Cuál era el ISSN de la revista?</p>,
  },
  {
    clase: "acta",
    x: 3,
    y: 8,
    r: 3,
    d: 0.6,
    dentro: (
      <>
        <b>Acta de inicio</b>
        <Lineas n={6} />
        <small>acta (2).pdf</small>
      </>
    ),
  },
];

const ORDEN = [
  { anio: "2019", icono: "fa", titulo: "Maestría en Ingeniería de Software", estado: "En CvLAC", clase: "hecho", detalle: "Título y acta de grado, guardados juntos" },
  { anio: "2021", icono: "art", titulo: "Artículo en revista indexada", estado: "En CvLAC", clase: "hecho", detalle: "ISSN, DOI y el PDF del artículo" },
  { anio: "2023", icono: "proy", titulo: "Proyecto alertas tempranas", estado: "Falta tu rol", clase: "falta", detalle: "Dinos si lo lideraste o participaste, y queda listo" },
  { anio: "2025", icono: "soft", titulo: "Aplicación accesible", estado: "Listo para CvLAC", clase: "listo", detalle: "Todo completo: solo falta copiarlo" },
  { anio: "2026", icono: "pon", titulo: "Ponencia de semilleros", estado: "Falta el certificado", clase: "falta", detalle: "Tómale una foto con el celular y se guarda aquí" },
];

/**
 * El problema en una escena que avanza con el desplazamiento: lo suelto cae en
 * la carpeta y vuelve a salir como separadores por año, con lo que falta a la vista.
 */
export function EscenaProblema() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cuadro = 0;
    const pintar = () => {
      cuadro = 0;
      const { top, height } = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      const tramo = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
      el.style.setProperty("--entra", tramo(0.04, 0.52).toFixed(4));
      el.style.setProperty("--sale", tramo(0.2, 0.74).toFixed(4));
    };
    const pedir = () => {
      cuadro ||= requestAnimationFrame(pintar);
    };
    // Solo escucha el desplazamiento mientras la escena está cerca.
    const o = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        window.addEventListener("scroll", pedir, { passive: true });
        pedir();
      } else window.removeEventListener("scroll", pedir);
    });
    o.observe(el);
    pintar();
    return () => {
      o.disconnect();
      window.removeEventListener("scroll", pedir);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  return (
    <section className="p-problema" ref={ref} aria-label="El problema">
      <div className="p-fijo">
        <div className="p-titulos wrap">
          <div className="p-antes">
            <h2>
              Investigas todo el año. <span>Tu CvLAC se queda atrás.</span>
            </h2>
            <p>Los productos se pierden entre correos, carpetas y certificados.</p>
          </div>
          <div className="p-despues">
            <h2>
              Cada cosa en su año. <span>Lo que falta, a la vista.</span>
            </h2>
            <p>Trayecta guarda cada producto una vez y te dice qué le falta.</p>
          </div>
        </div>
        <div className="p-mesa">
          <div className="p-atras" aria-hidden="true" />
          <ol className="p-separadores">
            {ORDEN.map((o, i) => (
              <li key={o.anio} tabIndex={0} style={{ "--i": i } as CSSProperties}>
                <span>{o.anio}</span>
                <div>
                  <Icono nombre={o.icono} />
                  <b>{o.titulo}</b>
                  <em data-clase={o.clase}>{o.estado}</em>
                  <small>{o.detalle}</small>
                </div>
              </li>
            ))}
          </ol>
          <div className="p-papeles" aria-hidden="true">
            {PAPELES.map((x) => (
              <div key={x.clase} className={`p-papel p-${x.clase}`} style={{ "--x": x.x, "--y": x.y, "--r": `${x.r}deg`, "--d": x.d } as CSSProperties}>
                {x.dentro}
              </div>
            ))}
          </div>
          <div className="p-tapa">
            <span>Registros sin soporte</span>
            <b>3 de 40</b>
            <i aria-hidden="true">
              {Array.from({ length: 20 }, (_, i) => (
                <u key={i} data-falta={[3, 9, 15].includes(i)} />
              ))}
            </i>
          </div>
        </div>
      </div>
    </section>
  );
}
