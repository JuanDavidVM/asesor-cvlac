"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Logo } from "@/components/ui";
import { cerrarSesion } from "@/features/auth/acciones";

import { SECCIONES_TRAYECTORIA } from "./trayectoria/secciones";

/** Secciones de las entregas 1 a 3. */
const SECCIONES = [
  { href: "/inicio", nombre: "Inicio" },
  { href: "/publicaciones", nombre: "Publicaciones" },
  { href: "/produccion", nombre: "Producción" },
  { href: "/trayectoria", nombre: "Trayectoria" },
  { href: "/evidencias", nombre: "Evidencias" },
  { href: "/recordatorios", nombre: "Recordatorios" },
  { href: "/perfil", nombre: "Mi perfil" },
];

const ACCIONES = [
  { href: "/publicaciones/nueva", nombre: "Nueva publicación", pista: "Crear" },
  { href: "/produccion/nuevo", nombre: "Nuevo producto", pista: "Crear" },
  { href: "/produccion/nuevo?tipo=evento_cientifico", nombre: "Nuevo evento científico", pista: "Crear" },
  ...SECCIONES_TRAYECTORIA.map((s) => ({ href: `${s.href}/nueva`, nombre: s.nuevo, pista: "Crear" })),
  ...SECCIONES_TRAYECTORIA.map((s) => ({ href: s.href, nombre: s.nombre, pista: "Trayectoria" })),
  { href: "/recordatorios/nuevo", nombre: "Nuevo recordatorio", pista: "Crear" },
  { href: "/recordatorios/calendario", nombre: "Calendario de recordatorios", pista: "Recordatorios" },
  { href: "/evidencias#subir", nombre: "Subir evidencia", pista: "Crear" },
  { href: "/perfil#lineas", nombre: "Líneas de investigación", pista: "Perfil" },
  { href: "/perfil#aportes", nombre: "Aportes y contribuciones", pista: "Perfil" },
];

function iniciales(nombre: string): string {
  return (
    nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "T"
  );
}

/** Cabecera de la app: pestañas, buscador de acciones (Ctrl K) y menú de cuenta. */
export function Cabecera({ nombre, correo }: { nombre: string; correo: string }) {
  const ruta = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const teclas = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaleta((v) => !v);
      }
      if (e.key === "Escape") {
        setPaleta(false);
        setMenu(false);
      }
    };
    const fuera = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("keydown", teclas);
    window.addEventListener("mousedown", fuera);
    return () => {
      window.removeEventListener("keydown", teclas);
      window.removeEventListener("mousedown", fuera);
    };
  }, []);

  useEffect(() => {
    setMenu(false);
    setPaleta(false);
  }, [ruta]);

  async function salir() {
    setSaliendo(true);
    await cerrarSesion();
    router.replace("/acceso?aviso=salida");
    router.refresh();
  }

  const activa = (href: string) => ruta === href || (href !== "/inicio" && ruta.startsWith(`${href}/`));

  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <header className="cabecera">
        <div className="contenedor cabecera-fila">
          <Link href="/inicio" aria-label="Trayecta, ir al inicio" className="cabecera-logo">
            <Logo />
          </Link>
          <nav aria-label="Secciones" className="pestanas">
            {SECCIONES.map((s) => (
              <Link key={s.href} href={s.href} className="pestana" aria-current={activa(s.href) ? "page" : undefined}>
                {s.nombre}
              </Link>
            ))}
          </nav>
          <button type="button" className="buscar" onClick={() => setPaleta(true)} aria-label="Buscar acciones (Ctrl K)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>Buscar</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="cuenta" ref={menuRef}>
            <button type="button" className="avatar" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)} title={nombre}>
              {iniciales(nombre)}
            </button>
            {menu ? (
              <div className="menu" role="menu">
                <div className="menu-quien">
                  <b>{nombre}</b>
                  <span>{correo}</span>
                </div>
                <Link role="menuitem" href="/perfil">
                  Mi perfil
                </Link>
                <Link role="menuitem" href="/cuenta">
                  Mi cuenta y datos
                </Link>
                <Link role="menuitem" href="/publicaciones/nueva">
                  Nueva publicación
                </Link>
                <button role="menuitem" type="button" onClick={salir} disabled={saliendo}>
                  {saliendo ? "Cerrando sesión…" : "Cerrar sesión"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      {paleta ? <Paleta cerrar={() => setPaleta(false)} /> : null}
    </>
  );
}

function Paleta({ cerrar }: { cerrar: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const opciones = useMemo(() => {
    const todas = [...SECCIONES.map((s) => ({ ...s, pista: "Ir a" })), ...ACCIONES];
    const n = q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return n ? todas.filter((o) => o.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(n)) : todas;
  }, [q]);

  function ir(i: number) {
    const o = opciones[i];
    if (!o) return;
    cerrar();
    router.push(o.href);
  }

  return (
    <>
      <div className="velo" onClick={cerrar} aria-hidden="true" />
      <div className="paleta" role="dialog" aria-modal="true" aria-label="Buscar acciones">
        <input
          autoFocus
          className="paleta-entrada"
          placeholder="¿A dónde quieres ir?"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, opciones.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === "Enter") ir(sel);
          }}
          aria-label="Buscar"
        />
        <ul className="paleta-lista" role="listbox">
          {opciones.map((o, i) => (
            <li key={o.href} role="option" aria-selected={i === sel}>
              <button type="button" onMouseEnter={() => setSel(i)} onClick={() => ir(i)}>
                <span>{o.nombre}</span>
                <small>{o.pista}</small>
              </button>
            </li>
          ))}
          {!opciones.length ? <li className="paleta-vacia">Nada coincide con «{q}».</li> : null}
        </ul>
      </div>
    </>
  );
}
