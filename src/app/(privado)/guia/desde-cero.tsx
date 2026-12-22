"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Icono } from "@/components/iconos";
import { TIPOS } from "@/features/registros/catalogo";

import { CAPITULOS, MENU_CVLAC, type Foco, type Pantalla, type PasoCvlac } from "./pasos-cvlac";

const GUARDADO = "trayecta-guia-cvlac";

/** CvLAC desde cero: en cada pantalla dibujada se toca lo mismo que se tocaría allá. */
export function DesdeCero() {
  const [cap, setCap] = useState(0);
  const [paso, setPaso] = useState(0);
  const [hecho, setHecho] = useState(false);
  const [vistos, setVistos] = useState<string[]>([]);
  const c = CAPITULOS[cap]!;
  const p = c.pasos[paso]!;
  const ultimo = cap === CAPITULOS.length - 1 && paso === c.pasos.length - 1;

  useEffect(() => {
    try {
      setVistos(JSON.parse(localStorage.getItem(GUARDADO) ?? "[]") as string[]);
    } catch {
      // Sin avance guardado se empieza desde el principio.
    }
  }, []);
  const marcar = (clave: string) =>
    setVistos((v) => {
      const n = v.includes(clave) ? v : [...v, clave];
      try {
        localStorage.setItem(GUARDADO, JSON.stringify(n));
      } catch {
        // El avance es una comodidad: sin almacenamiento, la guía funciona igual.
      }
      return n;
    });

  function ir(i: number, j: number) {
    setCap(i);
    setPaso(j);
    setHecho(false);
  }
  function siguiente() {
    if (paso < c.pasos.length - 1) return ir(cap, paso + 1);
    marcar(c.clave);
    if (cap < CAPITULOS.length - 1) ir(cap + 1, 0);
  }
  function anterior() {
    if (paso) ir(cap, paso - 1);
    else if (cap) ir(cap - 1, CAPITULOS[cap - 1]!.pasos.length - 1);
  }

  return (
    <>
      <section className="cero" aria-label="CvLAC desde cero">
        <nav className="cero-capitulos" aria-label="Capítulos">
          {CAPITULOS.map((x, i) => (
            <button key={x.clave} type="button" aria-current={i === cap ? "step" : undefined} data-visto={vistos.includes(x.clave) || undefined} onClick={() => ir(i, 0)}>
              <span>
                <Icono nombre={vistos.includes(x.clave) && i !== cap ? "listo" : x.icono} />
              </span>
              {x.nombre}
            </button>
          ))}
        </nav>
        <div className="cero-escena" key={`${cap}-${paso}`}>
          <div className="guia-dibujo cero-dibujo">
            <Dibujo paso={p} hecho={hecho} hacer={() => setHecho(true)} />
            {p.gesto ? (
              <p className="guia-gesto" data-hecho={hecho || undefined} aria-live="polite">
                <Icono nombre={hecho ? "listo" : "tocar"} tamano={18} />
                {hecho ? "Así es" : p.gesto}
              </p>
            ) : null}
          </div>
          <div className="guia-texto">
            <h1>{p.titulo}</h1>
            <p>{p.texto}</p>
            {p.ojo ? <p className="cero-ojo">{p.ojo}</p> : null}
            <div className="fila">
              {cap || paso ? (
                <button type="button" className="boton-icono" onClick={anterior} aria-label="Paso anterior">
                  <Icono nombre="volver" />
                </button>
              ) : null}
              <button type="button" className={`btn ${hecho || !p.gesto ? "btn-primario" : "btn-secundario"}`} onClick={ultimo ? () => { marcar(c.clave); ir(0, 0); } : siguiente}>
                {ultimo ? "Volver al principio" : "Siguiente"}
              </button>
              {p.ir ? <Enlace {...p.ir} /> : null}
            </div>
            <ol className="cero-puntos" aria-label={`Paso ${paso + 1} de ${c.pasos.length} en ${c.nombre}`}>
              {c.pasos.map((x, j) => (
                <li key={x.titulo} data-ahora={j === paso || undefined} data-pasado={j < paso || undefined} />
              ))}
            </ol>
          </div>
        </div>
      </section>
      <Mapa />
      <p className="sutil cero-fuente">
        Los dibujos son esquemas: CvLAC puede verse distinto. Basado en su página de entrada, su manual y las preguntas frecuentes de MinCiencias. Soporte: 01 8000 914446.
      </p>
    </>
  );
}

function Enlace({ texto, href }: { texto: string; href: string }) {
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma">
      {texto}
      <Icono nombre="abrir" tamano={16} />
    </a>
  ) : (
    <Link href={href} className="btn btn-fantasma">
      {texto}
    </Link>
  );
}

function Dibujo({ paso, hecho, hacer }: { paso: PasoCvlac; hecho: boolean; hacer: () => void }) {
  if (paso.pantalla === "camino")
    return (
      <div className="cero-camino" role="img" aria-label="Tú registras en CvLAC, tu grupo lo toma en GrupLAC y MinCiencias lo mide">
        {[
          ["persona", "Tú", "Registras lo que haces"],
          ["cvlac", "CvLAC", "Tu hoja de vida"],
          ["red", "GrupLAC", "Tu grupo lo vincula"],
          ["rec", "Medición", "MinCiencias lo valora"],
        ].map(([icono, t, d], i) => (
          <div key={t} style={{ animationDelay: `${i * 0.16}s` }}>
            <span>
              <Icono nombre={icono!} tamano={24} />
            </span>
            <b>{t}</b>
            <small>{d}</small>
          </div>
        ))}
      </div>
    );
  if (paso.pantalla === "maleta")
    return (
      <ul className="cero-maleta">
        {[
          ["persona", "Documento de identidad"],
          ["correo", "Correo personal"],
          ["emp", "Correo institucional"],
          ["archivo", "Soportes en PDF"],
        ].map(([icono, t], i) => (
          <li key={t} style={{ animationDelay: `${i * 0.12}s` }}>
            <Icono nombre={icono!} tamano={26} />
            {t}
          </li>
        ))}
      </ul>
    );
  return <PantallaCvlac p={paso.pantalla} foco={paso.foco} hecho={hecho} hacer={hacer} />;
}

/** Esquema de una pantalla de CvLAC. Lo señalado es lo único que se puede tocar. */
function PantallaCvlac({ p, foco, hecho, hacer }: { p: Pantalla; foco: Foco | undefined; hecho: boolean; hacer: () => void }) {
  const toca = (f: Foco) => (foco === f ? { "data-foco": hecho ? "hecho" : "si", onClick: hacer, tabIndex: 0 } : { tabIndex: -1, disabled: true });
  return (
    <div className="cv">
      <div className="cv-barra">
        <i />
        <i />
        <i />
        <span>{p.url}</span>
      </div>
      <div className="cv-cuerpo" data-menu={Boolean(p.menu) || undefined}>
        {p.menu ? (
          <div className="cv-menu">
            {["Datos generales", "Producción bibliográfica", "Producción técnica", "Proyectos"].map((m) =>
              m === p.menu ? (
                <button key={m} type="button" className="cv-menu-ahora" {...toca("menu")}>
                  {m}
                </button>
              ) : (
                <span key={m}>{m}</span>
              ),
            )}
          </div>
        ) : null}
        <div className="cv-pagina">
          <b>{p.titulo}</b>
          {p.aviso ? (
            <p className="cv-aviso">
              <Icono nombre="correo" tamano={18} />
              {p.aviso}
            </p>
          ) : null}
          {p.campos ? (
            p.menu ? (
              <ul className="cv-lista">
                {p.campos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <button type="button" className="cv-campos" aria-label="Formulario" data-lleno={(hecho && foco !== "enlace" && foco !== "olvido") || undefined} {...toca("campos")}>
                {p.campos.map((x, i) => (
                  <span key={x} style={{ transitionDelay: `${i * 0.12}s` }}>
                    <small>{x}</small>
                    <i>
                      <u style={{ transitionDelay: `${i * 0.12}s` }} />
                    </i>
                  </span>
                ))}
              </button>
            )
          ) : null}
          {p.casilla ? (
            <p className="cv-casilla" data-si={hecho || undefined}>
              <i>{hecho ? <Icono nombre="listo" tamano={12} /> : null}</i>
              {p.casilla}
            </p>
          ) : null}
          {p.adjunto ? (
            <p className="cv-adjunto">
              {hecho ? "certificado.pdf" : p.adjunto}
              <button type="button" {...toca("adjunto")}>
                {hecho ? "Borrar" : "Adjuntar"}
              </button>
            </p>
          ) : null}
          {p.boton ? (
            <button type="button" className="cv-boton" {...toca("boton")}>
              {p.boton}
            </button>
          ) : null}
          {p.olvido ? (
            <button type="button" className="cv-enlace" {...toca("olvido")}>
              {p.olvido}
            </button>
          ) : null}
          {p.enlace ? (
            <button type="button" className="cv-enlace" {...toca("enlace")}>
              {p.enlace}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const QUE_VA: Record<string, string> = {
  "Datos generales": "Quién eres: identificación, direcciones, formación, experiencia, áreas, líneas e idiomas.",
  "Participación en grupos": "Los grupos a los que perteneces y las invitaciones por responder.",
  "Producción bibliográfica": "Lo que publicaste. Si el libro no es resultado de investigación, va en «Demás tipos».",
  "Proceso de apropiación social del conocimiento (PASC)": "Lo que construiste con una comunidad. Pide una certificación firmada.",
  "Productos de investigación + Creación": "Obras, eventos artísticos, talleres de creación, licencias y empresas creativas.",
  "Actividades como evaluador": "Cuando fuiste jurado, par o parte de un comité.",
};
const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** El menú de CvLAC con lo que va en cada parte. Buscar un producto señala su lugar. */
function Mapa() {
  const [elegido, setElegido] = useState<string>("Datos generales");
  const [q, setQ] = useState("");
  const n = normal(q.trim());
  const de = useMemo(() => new Map(MENU_CVLAC.map((m) => [m as string, TIPOS.filter((t) => normal(t.rutaCvlac.split("›")[0]!.trim()) === normal(m))])), []);
  const coincide = (m: string) => Boolean(n) && (de.get(m) ?? []).some((t) => normal(`${t.nombre} ${t.descripcion}`).includes(n));
  const visto = n ? (MENU_CVLAC.find((m) => m === elegido && coincide(m)) ?? MENU_CVLAC.find(coincide) ?? null) : elegido;
  const tipos = (visto && de.get(visto)) || [];
  return (
    <section className="mapa" aria-labelledby="mapa">
      <div className="mapa-cabeza">
        <h2 id="mapa">¿Dónde está cada cosa en CvLAC?</h2>
        <label className="buscador">
          <Icono nombre="buscar" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca: ponencia, idioma, tesis" aria-label="Buscar dónde va un producto" />
        </label>
      </div>
      <div className="mapa-cuerpo">
        <div className="mapa-menu" role="group" aria-label="Menú de CvLAC">
          {MENU_CVLAC.map((m) => (
            <button key={m} type="button" aria-pressed={m === visto} data-apagado={(n && !coincide(m)) || undefined} onClick={() => { setElegido(m); if (!coincide(m)) setQ(""); }}>
              {m}
              <small>{de.get(m)?.length || ""}</small>
            </button>
          ))}
        </div>
        <div className="mapa-ficha" key={visto} aria-live="polite">
          {visto ? (
            <>
              <h3>{visto}</h3>
              <p>{QUE_VA[visto] ?? (tipos.length ? "Entra, elige el tipo y toca Crear." : "Obras, composiciones, montajes y piezas de radio, cine o televisión.")}</p>
              <ul>
                {tipos.map((t) => (
                  <li key={t.clave} data-hallado={(n && normal(`${t.nombre} ${t.descripcion}`).includes(n)) || undefined}>
                    <Link href={`/registros/nuevo?tipo=${t.clave}`}>
                      <Icono nombre={t.clave} />
                      <span>
                        <b>{t.nombre}</b>
                        <small>{t.rutaCvlac.split("›")[1]?.trim() ?? t.descripcion}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>No encontramos «{q}». Prueba con otra palabra.</p>
          )}
        </div>
      </div>
    </section>
  );
}
