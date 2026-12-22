"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { Logo } from "@/components/ui";
import { cerrarSesion } from "@/features/auth/acciones";

import { Preguntar, type Opcion } from "./preguntar";

const SECCIONES = [
  { href: "/inicio", nombre: "Inicio", icono: "inicio" },
  { href: "/registros", nombre: "Registros", icono: "registros" },
  { href: "/copiar", nombre: "CvLAC", icono: "cvlac" },
  { href: "/guia", nombre: "Guía", icono: "ayuda" },
];

const ACCIONES: Opcion[] = [
  { href: "/registros/nuevo", nombre: "Agregar un registro", icono: "mas" },
  { href: "/importar", nombre: "Importar desde Excel", icono: "excel" },
  { href: "/registros?vista=linea", nombre: "Línea de tiempo", icono: "registros" },
  { href: "/registros?vista=soportes", nombre: "Soportes", icono: "archivo" },
  { href: "/inicio?agenda=1", nombre: "Recordatorios", icono: "calendario" },
  { href: "/guia?tema=cvlac", nombre: "Empezar en CvLAC desde cero", icono: "llave" },
  { href: "/perfil", nombre: "Mi perfil", icono: "per" },
  { href: "/api/registros/exportar", nombre: "Exportar a Excel", icono: "bajar", descarga: true },
];

/** La escena de la guía que explica cada pantalla. */
function escenaDe(ruta: string): string {
  if (ruta.startsWith("/registros/nuevo") || ruta.startsWith("/importar")) return "/guia?paso=registrar";
  if (ruta.startsWith("/registros")) return "/guia?paso=completar";
  if (ruta.startsWith("/copiar")) return "/guia?paso=copiar";
  return "/guia";
}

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

/** Cabecera: tres secciones, agregar, buscar, ayuda y cuenta. En celular, la barra va abajo. */
export function Cabecera({ nombre, correo, publica }: { nombre: string; correo: string; publica: boolean }) {
  const ruta = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const cuenta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const teclas = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaleta(true);
      }
      if (e.key === "Escape") setMenu(false);
    };
    const fuera = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!cuenta.current?.contains(t) && !t.closest("[data-abre-cuenta]")) setMenu(false);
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

  const agregando = ruta.startsWith("/registros/nuevo") || ruta.startsWith("/importar");
  const activa = (href: string) => !agregando && (ruta === href || ruta.startsWith(`${href}/`));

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
              <Link key={s.href} href={s.href === "/guia" ? escenaDe(ruta) : s.href} className="pestana" aria-current={activa(s.href) ? "page" : undefined}>
                {s.nombre}
              </Link>
            ))}
          </nav>
          <button type="button" className="preguntar" onClick={() => setPaleta(true)} aria-label="Preguntar o buscar" aria-keyshortcuts="Control+K">
            <Icono nombre="chispa" tamano={18} />
            <span>Pregunta o busca</span>
            <kbd>Ctrl K</kbd>
          </button>
          <Link href="/registros/nuevo" className="btn btn-primario cabecera-agregar" aria-current={agregando ? "page" : undefined}>
            <Icono nombre="mas" tamano={18} />
            Agregar
          </Link>
          <div className="cuenta" ref={cuenta}>
            <button type="button" className="avatar" data-abre-cuenta aria-haspopup="true" aria-expanded={menu} aria-label="Tu cuenta" onClick={() => setMenu((v) => !v)}>
              {iniciales(nombre)}
            </button>
            {menu ? (
              <div className="menu">
                <div className="menu-quien">
                  <b>{nombre}</b>
                  <span>{correo}</span>
                </div>
                <Link href="/perfil">
                  <Icono nombre="per" tamano={18} />
                  Mi perfil
                </Link>
                {publica ? (
                  <Link href="/portada">
                    <Icono nombre="publicar" tamano={18} />
                    Publicaciones
                  </Link>
                ) : null}
                {publica ? (
                  <Link href="/seguimiento">
                    <Icono nombre="grupo" tamano={18} />
                    Seguimiento
                  </Link>
                ) : null}
                <a href="/api/registros/exportar" download>
                  <Icono nombre="bajar" tamano={18} />
                  Exportar a Excel
                </a>
                <button type="button" onClick={salir} disabled={saliendo}>
                  <Icono nombre="salir" tamano={18} />
                  {saliendo ? "Cerrando sesión…" : "Cerrar sesión"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <nav aria-label="Secciones, celular" className="barra-inferior">
        {[SECCIONES[0]!, SECCIONES[1]!].map((s) => (
          <EnlaceBarra key={s.href} {...s} activa={activa(s.href)} />
        ))}
        <Link href="/registros/nuevo" className="barra-agregar" aria-label="Agregar" aria-current={agregando ? "page" : undefined}>
          <Icono nombre="mas" tamano={24} />
        </Link>
        <EnlaceBarra {...SECCIONES[2]!} activa={activa("/copiar")} />
        <button type="button" data-abre-cuenta aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
          <Icono nombre="per" tamano={22} />
          Cuenta
        </button>
      </nav>

      {paleta ? <Preguntar opciones={[...SECCIONES, ...ACCIONES]} cerrar={() => setPaleta(false)} /> : null}
    </>
  );
}

function EnlaceBarra({ href, nombre, icono, activa }: { href: string; nombre: string; icono: string; activa: boolean }) {
  return (
    <Link href={href} aria-current={activa ? "page" : undefined}>
      <Icono nombre={icono} tamano={22} />
      {nombre}
    </Link>
  );
}
