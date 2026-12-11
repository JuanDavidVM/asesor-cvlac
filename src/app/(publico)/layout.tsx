import Link from "next/link";
import type { ReactNode } from "react";

import "./acceso.css";

/**
 * Layout del acceso: panel visual a la izquierda y formulario a la derecha.
 * Las páginas de este grupo son públicas; cada una decide si redirige a quien
 * ya tiene sesión.
 */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <div className="acceso-fondo">
      <main className="acceso">
        <PanelTrayecto />
        <section className="acceso-form">
          <div className="acceso-form-interior">{children}</div>
        </section>
      </main>
    </div>
  );
}

/** Hitos de ejemplo del panel. Son decorativos y ficticios. */
const HITOS = [
  { x: 110, y: 304, anio: "2019", que: "Ponencia", delay: 0.9 },
  { x: 262, y: 226, anio: "2021", que: "Proyecto", delay: 1.3 },
  { x: 420, y: 116, anio: "2024", que: "Artículo", delay: 1.8 },
];

function PanelTrayecto() {
  return (
    <aside className="acceso-visual" aria-label="Trayecta">
      <svg className="acceso-ruta" viewBox="0 0 600 640" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
        <defs>
          <linearGradient id="acc-trazo" x1="0" x2="1">
            <stop offset="0" stopColor="#5B9BFF" stopOpacity="0.15" />
            <stop offset="0.45" stopColor="#5B9BFF" />
            <stop offset="1" stopColor="#9CC3FF" />
          </linearGradient>
        </defs>
        <path
          className="trazo"
          d="M-20 340 C 50 340, 74 314, 110 304 S 200 240, 262 226 S 370 188, 420 116 S 500 4, 640 -16"
          fill="none"
          stroke="url(#acc-trazo)"
          strokeWidth="2.2"
        />
        <path
          className="trazo"
          d="M-20 362 C 60 362, 86 338, 124 328 S 214 264, 276 250 S 384 212, 434 140 S 514 28, 640 8"
          fill="none"
          stroke="#5B9BFF"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        {HITOS.map((h) => (
          <g key={h.anio} className="hito" style={{ animationDelay: `${h.delay}s` }}>
            <line x1={h.x} y1={h.y - 8} x2={h.x} y2={h.y - 44} stroke="#9CB4D8" strokeOpacity="0.5" strokeDasharray="2 3" />
            <circle cx={h.x} cy={h.y} r="5.5" fill="#FFFFFF" />
            <text x={h.x + 8} y={h.y - 50} fill="#FFFFFF" fontSize="11.5" fontFamily="var(--font-geist-mono), monospace">
              {h.que}
            </text>
            <text x={h.x + 8} y={h.y - 36} fill="#9CB4D8" fontSize="10" fontFamily="var(--font-geist-mono), monospace" letterSpacing="0.5">
              {h.anio}
            </text>
          </g>
        ))}
      </svg>

      <div className="acceso-chips" aria-hidden="true">
        <div className="acceso-chip" style={{ animationDelay: "2.6s" }}>
          <i style={{ background: "#ECFDF3", color: "#067647" }}>✓</i>
          <span>
            CV-0007 listo para CvLAC
            <small>Artículo · todos los campos</small>
          </span>
        </div>
        <div className="acceso-chip" style={{ animationDelay: "3s" }}>
          <i style={{ background: "#FFFAEB", color: "#B54708" }}>!</i>
          <span>
            Falta el DOI en CV-0003
            <small>Un clic y lo completas</small>
          </span>
        </div>
      </div>

      <Link href="/" style={{ color: "#FFFFFF", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 30, height: 30, borderRadius: 9, background: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 30 30" aria-hidden="true">
            <path d="M6 21 C 10 21, 11 11, 15.5 11 S 21 17, 24 11" fill="none" stroke="#004F9F" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="24" cy="11" r="2.8" fill="#004F9F" />
          </svg>
        </span>
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.03em" }}>trayecta</span>
      </Link>

      <div>
        <p className="acceso-titular">
          Retoma tu trayecto
          <span className="serif">donde lo dejaste.</span>
        </p>
        <p className="foco" aria-label="Registra, revisa, prepara y reporta">
          <span>Registra</span>
          <span>Revisa</span>
          <span>Prepara</span>
          <span>Reporta</span>
        </p>
        <p className="acceso-pie">
          <span className="punto" aria-hidden="true" />
          Unicamacho · Decanatura Asociada de Investigaciones
        </p>
      </div>
    </aside>
  );
}
