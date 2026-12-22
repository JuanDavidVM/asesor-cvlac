"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import type { DestacadoVista } from "@/features/destacados/casos-de-uso";

import { useALaVista, useSinMovimiento } from "./a-la-vista";
import { Visor } from "./visor";

type Filtro = "todo" | "foto" | "articulo";
const FILTROS: { valor: Filtro; nombre: string }[] = [
  { valor: "todo", nombre: "Todo" },
  { valor: "foto", nombre: "Eventos" },
  { valor: "articulo", nombre: "Artículos" },
];

export function mesYAnio(fecha: string): string {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString("es-CO", { month: "long", year: "numeric" });
}

/** Tintas de las cubiertas y el tono del fondo que las acompaña. */
const TINTAS = [
  { cubierta: "#0b4f9c", tono: "#06264c" },
  { cubierta: "#11624a", tono: "#0a3227" },
  { cubierta: "#7a2740", tono: "#3a1220" },
  { cubierta: "#8a4b12", tono: "#40230a" },
];
const tintaDe = (d: DestacadoVista) => TINTAS[[...d.id].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTAS.length]!;

/** La cara de una publicación: su foto o, si es un artículo sin imagen, la cubierta de su revista. */
export function Cara({ d, alCargar }: { d: DestacadoVista; alCargar?: (img: HTMLImageElement) => void }) {
  if (d.tieneImagen) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/destacados/${d.id}`}
        alt=""
        draggable={false}
        decoding="async"
        ref={(el) => {
          if (el?.complete && el.naturalWidth) alCargar?.(el);
        }}
        onLoad={(e) => alCargar?.(e.currentTarget)}
      />
    );
  }
  return (
    <span className="p-cubierta" style={{ background: tintaDe(d).cubierta }}>
      <small>{d.lugar ?? "Artículo"}</small>
      <b>{d.titulo}</b>
      <span>
        {d.autores ?? ""}
        <br />
        {mesYAnio(d.fecha)}
      </span>
    </span>
  );
}

/** Un tono oscuro sacado de la foto: el fondo acompaña a la tarjeta sin quitarle contraste al texto. */
function tonoDe(img: HTMLImageElement): string | null {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 12;
  const c = lienzo.getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  c.drawImage(img, 0, 0, 12, 12);
  const px = c.getImageData(0, 0, 12, 12).data;
  // Pesa más lo saturado: así manda el color de la foto y no sus blancos.
  let r = 0, g = 0, b = 0, peso = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [R, G, B] = [px[i]!, px[i + 1]!, px[i + 2]!];
    const w = (Math.max(R, G, B) - Math.min(R, G, B)) ** 2 + 1;
    r += R * w;
    g += G * w;
    b += B * w;
    peso += w;
  }
  [r, g, b] = [r / peso / 255, g / peso / 255, b / peso / 255];
  const max = Math.max(r, g, b);
  const dif = max - Math.min(r, g, b);
  const matiz = !dif ? 212 : 60 * (max === r ? ((g - b) / dif + 6) % 6 : max === g ? (b - r) / dif + 2 : (r - g) / dif + 4);
  // Un amarillo oscuro se vuelve café: en ese caso acompaña el azul de la casa.
  const h = matiz > 28 && matiz < 80 ? 214 : matiz;
  return `hsl(${h.toFixed(0)} 52% 15%)`;
}

/**
 * Fotos de eventos y artículos en un abanico que gira: la del centro en color y
 * las demás en gris. Se arrastra, se usa con el teclado y avanza sola mientras
 * se ve. Un solo pintor coloca todas las tarjetas a partir de `pos`.
 */
export function Carrusel({ destacados }: { destacados: DestacadoVista[] }) {
  const escena = useRef<HTMLElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const meta = useRef(0);
  const abanico = useRef(0);
  const cuadro = useRef(0);
  const arrastre = useRef<{ x: number; pos: number; mov: number; v: number; ultimo: number } | null>(null);
  const visible = useALaVista(escena);
  const quieto = useSinMovimiento();
  const [filtro, setFiltro] = useState<Filtro>("todo");
  const [centro, setCentro] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [encima, setEncima] = useState(false);
  const [tonos, setTonos] = useState<Record<string, string>>({});
  const [abierta, setAbierta] = useState<{ d: DestacadoVista; desde: DOMRect } | null>(null);
  const items = useMemo(() => destacados.filter((d) => filtro === "todo" || d.clase === filtro), [destacados, filtro]);
  const n = items.length;
  // Con pocas tarjetas el giro completo dejaría huecos: entonces va de punta a punta.
  const circular = n >= 7;
  const hayAmbas = destacados.some((d) => d.clase === "foto") && destacados.some((d) => d.clase === "articulo");

  const pintar = useCallback(() => {
    const caja = pista.current;
    if (!caja) return;
    const paso = window.innerWidth < 761 ? 14.5 : 15.5;
    caja.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => {
      let d = Number(el.dataset.i) - pos.current;
      if (circular) d = ((((d + n / 2) % n) + n) % n) - n / 2;
      const lejos = Math.abs(d);
      const cerca = Math.max(0, 1 - lejos);
      const a = abanico.current;
      const escala = 0.84 + 0.16 * cerca;
      // El giro parte de un punto lejano; la escala se compensa para que cada tarjeta encoja sobre su propio centro.
      const sube = -(1 - escala) * 270;
      el.style.transform = `rotate(${(d * paso * a).toFixed(3)}deg) translateY(calc(${sube.toFixed(2)}% + ${((1 - a) * 90).toFixed(2)}px)) scale(${escala.toFixed(3)})`;
      el.style.opacity = lejos > 4.2 ? "0" : "1";
      el.style.zIndex = String(100 - Math.round(lejos * 10));
      el.style.visibility = lejos > 4.2 ? "hidden" : "visible";
    });
  }, [circular, n]);

  /** Lleva `pos` a `meta` con un resorte suave y se detiene al llegar. */
  const animar = useCallback(() => {
    cancelAnimationFrame(cuadro.current);
    let antes = performance.now();
    const seguir = (ahora: number) => {
      const dt = Math.min(48, ahora - antes) / 1000;
      antes = ahora;
      const k = 1 - Math.exp(-dt * 6.5);
      if (!arrastre.current) pos.current += (meta.current - pos.current) * k;
      abanico.current += (1 - abanico.current) * (1 - Math.exp(-dt * 4));
      pintar();
      if (arrastre.current || Math.abs(meta.current - pos.current) > 0.001 || abanico.current < 0.999) cuadro.current = requestAnimationFrame(seguir);
    };
    cuadro.current = requestAnimationFrame(seguir);
  }, [pintar]);

  const ir = useCallback(
    (destino: number) => {
      const t = circular ? destino : Math.max(0, Math.min(n - 1, destino));
      meta.current = t;
      setCentro(((Math.round(t) % n) + n) % n);
      if (quieto) {
        pos.current = t;
        abanico.current = 1;
        pintar();
      } else animar();
    },
    [animar, circular, n, pintar, quieto],
  );

  // Al llegar a la vista, el mazo se abre en abanico. Al filtrar, vuelve a repartirse.
  useEffect(() => {
    abanico.current = 0;
    pos.current = circular ? 0 : Math.floor((n - 1) / 2);
    meta.current = pos.current;
    setCentro(Math.round(pos.current));
    pintar();
  }, [filtro, n, circular, pintar]);
  useEffect(() => {
    if (!visible) return;
    ir(meta.current);
    window.addEventListener("resize", pintar);
    return () => {
      window.removeEventListener("resize", pintar);
      cancelAnimationFrame(cuadro.current);
    };
  }, [visible, ir, pintar]);

  useEffect(() => {
    if (!visible || quieto || pausa || encima || abierta || n < 2) return;
    const t = window.setInterval(() => {
      if (!arrastre.current && !document.hidden) ir(!circular && meta.current >= n - 1 ? 0 : Math.round(meta.current) + 1);
    }, 3200);
    return () => window.clearInterval(t);
  }, [visible, quieto, pausa, encima, abierta, n, circular, ir]);

  const ANCHO = 210;
  function soltar() {
    const a = arrastre.current;
    arrastre.current = null;
    if (a) ir(Math.round(pos.current - a.v * 9));
  }

  const anotarTono = useCallback((id: string, img: HTMLImageElement) => {
    const tono = tonoDe(img);
    if (tono) setTonos((t) => (t[id] ? t : { ...t, [id]: tono }));
  }, []);

  /** La tarjeta del centro se inclina hacia el cursor. */
  function inclinar(e: React.PointerEvent<HTMLElement>) {
    if (quieto || e.pointerType !== "mouse" || arrastre.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--gx", `${(((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--gy", `${(((e.clientY - r.top) / r.height - 0.5) * -12).toFixed(2)}deg`);
  }

  const actual = items[centro];
  const fondo = actual ? (actual.tieneImagen ? tonos[actual.id] : tintaDe(actual).tono) : undefined;
  return (
    <section className="p-galeria" ref={escena} style={fondo ? { backgroundColor: fondo } : undefined} aria-roledescription="carrusel" aria-label="Eventos y artículos">
      <div className="wrap p-galeria-cabeza">
        <h2>Lo que estamos investigando</h2>
        {hayAmbas ? (
          <div className="p-filtros" role="group" aria-label="Mostrar">
            {FILTROS.map((f) => (
              <button key={f.valor} type="button" aria-pressed={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
                {f.nombre}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div
        className="p-pista"
        ref={pista}
        onPointerEnter={(e) => e.pointerType === "mouse" && setEncima(true)}
        onPointerLeave={() => setEncima(false)}
        onFocus={() => setEncima(true)}
        onBlur={() => setEncima(false)}
        onPointerDown={(e) => {
          if (e.button) return;
          arrastre.current = { x: e.clientX, pos: pos.current, mov: 0, v: 0, ultimo: e.clientX };
          animar();
        }}
        onPointerMove={(e) => {
          const a = arrastre.current;
          if (!a) return;
          const dx = e.clientX - a.x;
          a.mov = Math.max(a.mov, Math.abs(dx));
          if (a.mov > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
          a.v = (e.clientX - a.ultimo) / ANCHO;
          a.ultimo = e.clientX;
          pos.current = a.pos - dx / ANCHO;
          if (!circular) pos.current = Math.max(-0.4, Math.min(n - 0.6, pos.current));
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") ir(Math.round(meta.current) + 1);
          else if (e.key === "ArrowLeft") ir(Math.round(meta.current) - 1);
        }}
      >
        {items.map((d, i) => (
          <button
            key={d.id}
            type="button"
            data-i={i}
            className="p-carta"
            data-centro={i === centro || undefined}
            tabIndex={i === centro ? 0 : -1}
            onPointerMove={i === centro ? inclinar : undefined}
            onPointerLeave={(e) => {
              e.currentTarget.style.removeProperty("--gx");
              e.currentTarget.style.removeProperty("--gy");
            }}
            aria-label={`${d.clase === "foto" ? "Evento" : "Artículo"}: ${d.titulo}`}
            onDragStart={(e) => e.preventDefault()}
            onClick={(e) => {
              if (i === centro) return setAbierta({ d, desde: e.currentTarget.getBoundingClientRect() });
              let salto = i - centro;
              if (circular && Math.abs(salto) > n / 2) salto -= Math.sign(salto) * n;
              ir(Math.round(meta.current) + salto);
            }}
          >
            <span className="p-carta-cara">
              <Cara d={d} alCargar={(img) => anotarTono(d.id, img)} />
            </span>
          </button>
        ))}
      </div>
      <div className="p-galeria-pie">
        {actual ? (
          <div className="p-leyenda" key={actual.id}>
            <h3>{actual.titulo}</h3>
            <p>{[actual.lugar, mesYAnio(actual.fecha)].filter(Boolean).join(", ")}</p>
          </div>
        ) : null}
        {n > 1 ? (
          <div className="p-mandos">
            <button type="button" onClick={() => ir(Math.round(meta.current) - 1)} disabled={!circular && centro === 0} aria-label="Anterior">
              <Icono nombre="volver" />
            </button>
            {actual ? (
              <button
                type="button"
                className="p-ver"
                onClick={() => {
                  const el = pista.current?.querySelector(`[data-i="${centro}"]`);
                  if (el) setAbierta({ d: actual, desde: el.getBoundingClientRect() });
                }}
              >
                {actual.clase === "foto" ? "Ver el evento" : "Ver el artículo"}
              </button>
            ) : null}
            {!quieto ? (
              <button type="button" onClick={() => setPausa((v) => !v)} aria-label={pausa ? "Reanudar" : "Pausar"}>
                <Icono nombre={pausa ? "reproducir" : "pausa"} />
              </button>
            ) : null}
            <button type="button" onClick={() => ir(Math.round(meta.current) + 1)} disabled={!circular && centro === n - 1} aria-label="Siguiente">
              <Icono nombre="seguir" />
            </button>
          </div>
        ) : null}
      </div>
      {abierta ? <Visor d={abierta.d} desde={abierta.desde} quieto={quieto} cerrar={() => setAbierta(null)} /> : null}
    </section>
  );
}
