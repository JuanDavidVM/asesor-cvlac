"use client";

import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

/** Una pieza por tipo de producto. El tono solo da variedad. */
const PIEZAS = ["art", "pon", "soft", "lib", "proy", "tes", "pat", "taller", "obra", "curso", "fa", "exp", "dig", "red", "inf", "idi"] as const;
/** Dos de cada una: así caen en montón y no en una fila. */
const MONTON = [...PIEZAS, ...PIEZAS.slice().reverse()];
const COLUMNAS = [
  { titulo: "Producto", enlaces: [["Plataforma", "#plataforma"], ["La ruta", "#ruta"], ["Grupos", "#grupos"], ["Preguntas", "#preguntas"]] },
  { titulo: "Unicamacho", enlaces: [["Investigación", "https://www.uniajc.edu.co/investigacion/"], ["Repositorio", "https://repositorio.uniajc.edu.co/"]] },
  { titulo: "MinCiencias", enlaces: [["CvLAC", "https://scienti.minciencias.gov.co/cvlac/"], ["GrupLAC", "https://scienti.minciencias.gov.co/gruplac/"]] },
] as const;

interface Cuerpo {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
}

/**
 * El pie resume el producto en un gesto: las piezas de una trayectoria caen en
 * desorden sobre el nombre, se dejan empujar y, con un botón, quedan en fila.
 */
export function Pie() {
  const pozo = useRef<HTMLDivElement>(null);
  const visible = useALaVista(pozo);
  const quieto = useSinMovimiento();
  const [orden, setOrden] = useState(false);
  const cuerpos = useRef<Cuerpo[]>([]);
  const cursor = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const ordenado = orden || quieto;

  useEffect(() => {
    const el = pozo.current;
    if (!el || !visible) return;
    const fichas = [...el.querySelectorAll<HTMLElement>(".f-pieza")].filter((f) => f.offsetWidth);
    let ancho = el.clientWidth;
    let alto = el.clientHeight;
    const r = fichas[0]!.offsetWidth / 2;
    if (cuerpos.current.length !== fichas.length) {
      // Repartidas y a distinta altura: caen una tras otra, no en bloque.
      cuerpos.current = fichas.map((_, i) => ({ x: ((i * 11) % (fichas.length - 1)) * ((ancho - 2 * r) / (fichas.length - 1)) + r, y: -r - ((i * 5) % 11) * r * 2.1, vx: ((i * 37) % 11) / 5 - 1, vy: 0, a: ((i * 53) % 60) - 30, va: 0 }));
    }
    const c = cuerpos.current;
    const pintar = () => fichas.forEach((f, i) => (f.style.transform = `translate(${(c[i]!.x - r).toFixed(1)}px, ${(c[i]!.y - r).toFixed(1)}px) rotate(${c[i]!.a.toFixed(1)}deg)`));

    const fila = () => {
      const porFila = Math.min(fichas.length, Math.max(4, Math.floor(ancho / (2 * r + 8))));
      const filas = Math.ceil(fichas.length / porFila);
      return fichas.map((_, i) => {
        const f = Math.floor(i / porFila);
        const enEsta = Math.min(porFila, fichas.length - f * porFila);
        return { x: ((i % porFila) + 0.5) * (ancho / enEsta), y: alto - r - (filas - 1 - f) * (2 * r + 10) };
      });
    };
    if (quieto) {
      fila().forEach((d, i) => Object.assign(c[i]!, d, { a: 0 }));
      pintar();
      return;
    }

    let cuadro = 0;
    let antes = performance.now();
    let calma = 0;
    const andar = (ahora: number) => {
      const dt = Math.min(2, (ahora - antes) / 16.7);
      antes = ahora;
      let energia = 0;
      if (orden) {
        fila().forEach((d, i) => {
          const b = c[i]!;
          b.vx = (b.vx + (d.x - b.x) * 0.06 * dt) * 0.74;
          b.vy = (b.vy + (d.y - b.y) * 0.06 * dt) * 0.74;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.a += (Math.round(b.a / 360) * 360 - b.a) * 0.14 * dt;
          energia += Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.a % 360) * 0.02;
        });
      } else {
        const m = cursor.current;
        for (const b of c) {
          b.vy += 0.62 * dt;
          if (m) {
            const dx = b.x - m.x;
            const dy = b.y - m.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < r * 2) {
              const fuerza = (1 - d / (r * 2)) * 2.4;
              b.vx += (dx / d) * fuerza + m.dx * 0.12;
              b.vy += (dy / d) * fuerza + m.dy * 0.12;
              calma = 0;
            }
          }
          b.vx = Math.max(-18, Math.min(18, b.vx * 0.992));
          b.vy = Math.max(-18, Math.min(18, b.vy));
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        for (let vuelta = 0; vuelta < 4; vuelta++) {
          for (let i = 0; i < c.length; i++) {
            const p = c[i]!;
            for (let j = i + 1; j < c.length; j++) {
              const q = c[j]!;
              const dx = q.x - p.x;
              const dy = q.y - p.y;
              const d = Math.hypot(dx, dy) || 0.01;
              const encima = 2 * r * 1.03 - d;
              if (encima <= 0) continue;
              const nx = dx / d;
              const ny = dy / d;
              p.x -= (nx * encima) / 2;
              p.y -= (ny * encima) / 2;
              q.x += (nx * encima) / 2;
              q.y += (ny * encima) / 2;
              const choque = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
              if (choque > 0) {
                p.vx -= nx * choque * 0.62;
                p.vy -= ny * choque * 0.62;
                q.vx += nx * choque * 0.62;
                q.vy += ny * choque * 0.62;
              }
            }
            if (p.x < r) [p.x, p.vx] = [r, Math.abs(p.vx) * 0.4];
            if (p.x > ancho - r) [p.x, p.vx] = [ancho - r, -Math.abs(p.vx) * 0.4];
            if (p.y > alto - r) {
              p.y = alto - r;
              p.vy = p.vy > 1.6 ? -p.vy * 0.32 : 0;
              p.vx *= 0.94;
            }
          }
        }
        for (const b of c) {
          b.a += ((b.vx * dt) / r) * 57;
          energia += Math.abs(b.vx) + Math.abs(b.vy) * 0.3;
        }
      }
      if (cursor.current) cursor.current.dx = cursor.current.dy = 0;
      pintar();
      // En reposo deja de calcular: lo despierta el cursor o el botón.
      calma = energia < c.length * 0.28 ? calma + 1 : 0;
      cuadro = calma > 50 ? 0 : requestAnimationFrame(andar);
    };
    const despertar = () => {
      calma = 0;
      if (cuadro) return;
      antes = performance.now();
      cuadro = requestAnimationFrame(andar);
    };
    const mover = (e: PointerEvent) => {
      const k = el.getBoundingClientRect();
      const x = e.clientX - k.left;
      const y = e.clientY - k.top;
      const previo = cursor.current;
      cursor.current = { x, y, dx: previo ? x - previo.x : 0, dy: previo ? y - previo.y : 0 };
      despertar();
    };
    const salir = () => (cursor.current = null);
    const medir = new ResizeObserver(() => {
      ancho = el.clientWidth;
      alto = el.clientHeight;
      despertar();
    });
    medir.observe(el);
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerdown", mover);
    el.addEventListener("pointerleave", salir);
    el.addEventListener("pointerup", salir);
    despertar();
    return () => {
      cancelAnimationFrame(cuadro);
      medir.disconnect();
      el.removeEventListener("pointermove", mover);
      el.removeEventListener("pointerdown", mover);
      el.removeEventListener("pointerleave", salir);
      el.removeEventListener("pointerup", salir);
    };
  }, [visible, orden, quieto]);

  return (
    <footer className="f-pie">
      <div className="wrap f-arriba">
        <div className="f-lema">
          <p>{ordenado ? "Así se ve tu trayectoria con Trayecta." : "Así se ve una trayectoria sin ordenar."}</p>
          {quieto ? null : (
            <button type="button" onClick={() => setOrden((v) => !v)}>
              {orden ? "Soltarla otra vez" : "Ordenarla"}
            </button>
          )}
        </div>
        {COLUMNAS.map((c) => (
          <nav key={c.titulo} aria-label={c.titulo}>
            <h2>{c.titulo}</h2>
            {c.enlaces.map(([t, a]) => (
              <a key={t} href={a}>
                {t}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <div className="f-pozo" ref={pozo} aria-hidden="true">
        {MONTON.map((p, i) => (
          <span key={i} className="f-pieza" data-tono={i % 4}>
            <Icono nombre={p} />
          </span>
        ))}
      </div>
      <div className="f-nombre" aria-hidden="true">
        trayecta
      </div>
      <div className="f-base">
        <div className="wrap">
          <span>© 2026 Institución Universitaria Antonio José Camacho</span>
          <span>Trayecta no está afiliada a MinCiencias</span>
        </div>
      </div>
    </footer>
  );
}
