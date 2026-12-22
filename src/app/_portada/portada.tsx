"use client";

/**
 * Portada pública de Trayecta.
 *
 * Parte de la maqueta aprobada (docs/diseno, Portada.dc.html): conserva sus
 * secciones y textos. La ruta del inicio, el carrusel y «El problema» viven en
 * sus propios archivos. La lógica de las demos
 * (revisión, ruta, evidencias, grupos, preguntas) es la de la maqueta y usa
 * solo datos ilustrativos. Los enlaces llevan a las pantallas reales.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";

import { Marca } from "@/components/ui";
import type { DestacadoVista } from "@/features/destacados/casos-de-uso";

import { Carrera } from "./carrera";
import { Carrusel } from "./carrusel";
import { Cierre, type Primero } from "./cierre";
import { Copiado } from "./copiado";
import { EscenaProblema } from "./escena-problema";
import { DesdeExcel } from "./excel";
import { Grupos } from "./grupos";
import { HeroRuta } from "./hero-ruta";
import { Pasos } from "./pasos";
import { Pie } from "./pie";
import { Roles } from "./roles";
import { Ruta } from "./ruta";
import "./portada.css";
import "./piezas.css";
import "./secciones.css";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Estado = Record<string, any>;

/** Convierte un estilo en línea escrito como texto CSS al objeto de React. */
function css(texto: string): CSSProperties {
  const estilo: Record<string, string> = {};
  for (const decl of texto.split(/;(?![^(]*\))/)) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    const valor = decl.slice(i + 1).trim();
    if (!prop) continue;
    const clave = prop.startsWith("--")
      ? prop
      : prop.replace(/^-webkit-/, "Webkit-").replace(/-([a-z])/g, (_, l: string) => l.toUpperCase());
    estilo[clave] = valor;
  }
  return estilo as CSSProperties;
}

function useValores(): any {
  const [st, setEstado] = useState<Estado>({});
  const set = (parcial: Estado) => setEstado((previo) => ({ ...previo, ...parcial }));

  useEffect(() => {
    const alDesplazar = () => {
      const y = window.scrollY || 0;
      setEstado((previo) => {
        const sc = previo.sc ? y > 6 : y > 72;
        return sc === !!previo.sc ? previo : { ...previo, sc };
      });
    };
    window.addEventListener("scroll", alDesplazar, { passive: true });
    alDesplazar();
    return () => {
      window.removeEventListener("scroll", alDesplazar);
    };
  }, []);

  // ---- Lógica de la maqueta, sin cambios salvo el acceso al estado ----

    const FQ: any[] = [
      ['¿Trayecta se conecta con CvLAC?','No. Trayecta no envía nada a MinCiencias. Te deja cada registro listo y en el orden de CvLAC para que lo cargues tú, sin errores.'],
      ['¿Quién puede ver mis registros?','Solo tú. Tus registros, evidencias y recordatorios son privados. Las fotos y artículos de esta página los publica un administrador y no salen de tu cuenta.'],
      ['¿Qué pasa cuando marco algo como reportado?','Queda en tu historial con la fecha. Si lo marcaste por error, puedes deshacerlo desde el detalle del registro.'],
      ['¿Qué archivos puedo subir como evidencia?','Documentos e imágenes, con límites de tamaño y formato, unidos al registro que respaldan.'],
      ['¿Me avisa cuando algo se vence?','Sí, dentro de Trayecta. Ves tus recordatorios pendientes, vencidos y atendidos.']
    ];
    const qo = st.q === undefined ? 0 : st.q;
    const faq = FQ.map(([q, a], i) => { const open = i === qo; return { q, a, n: String(i + 1).padStart(2, '0'), open: open ? 'true' : 'false', sym: open ? '−' : '+',
      pick: () => set({ q: open ? -1 : i }),
      box: 'border-radius:18px;border:1px solid ' + (open ? '#D3E1F4' : '#E6EBF3') + ';background:' + (open ? 'linear-gradient(180deg,#FFFFFF,#F4F8FD)' : '#FFFFFF') + ';box-shadow:' + (open ? '0 24px 48px -36px rgba(0,40,90,0.45)' : 'none') + ';transition:all .3s',
      ic: 'flex-shrink:0;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:18px;' + (open ? 'background:#004F9F;color:#FFFFFF' : 'border:1px solid #D3DCE8;color:#0A1628'),
      as: open ? 'margin:0;padding:0 22px 22px 60px;font-size:15px;line-height:1.65;color:#4A5568;max-width:640px' : 'display:none' }; });
    return { faq,
      navSt: 'display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 auto;transition:max-width .45s cubic-bezier(.22,1,.36,1),height .45s cubic-bezier(.22,1,.36,1),background .35s,box-shadow .35s,border-color .35s,padding .45s;border-radius:999px;' + (st.sc ? 'max-width:1080px;height:60px;padding:0 8px 0 20px;background:rgba(255,255,255,0.78);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);border:1px solid rgba(214,225,240,0.9);box-shadow:inset 0 1px 0 #FFFFFF,0 22px 44px -26px rgba(0,40,90,0.45)' : 'max-width:1240px;height:78px;padding:0 32px;background:rgba(255,255,255,0);border:1px solid rgba(214,225,240,0);box-shadow:none') };
}

export function Portada({ destacados, primeros, grupos }: { destacados: DestacadoVista[]; primeros: Primero[]; grupos: number }) {
  const { faq, navSt } = useValores();
  return (
    <div className="portada">
      <div style={{ position: "relative", background: "#F7F9FC", overflow: "clip" }}>
        {" "}
        <div aria-hidden="true" className="aurora">
          <div className="aur-mesh">
          </div>
          <div className="grain" style={{ opacity: "0.16", WebkitMaskImage: "radial-gradient(42% 55% at 76% 22%,#000,transparent)", maskImage: "radial-gradient(42% 55% at 76% 22%,#000,transparent)" }}>
          </div>
        </div>
        {" "}
        <div aria-hidden="true" className="sprog">
        </div>
        {" "}
        <div className="navwrap">
          {" "}
          <header className="hdr" style={css(navSt)}>
            {" "}
            <a href="#" aria-label="Trayecta, inicio" style={{ display: "flex", alignItems: "center", gap: "9px", color: "#0A1628" }}>
              <Marca tamano={28} />
              <span style={{ fontSize: "19px", fontWeight: "600", letterSpacing: "-0.035em" }}>
                {"trayecta"}
              </span>
            </a>
            {" "}
            <nav className="nl" aria-label="Principal" style={{ display: "flex", gap: "28px" }}>
              <a href="#plataforma">
                {"Plataforma"}
              </a>
              <a href="#ruta">
                {"La ruta"}
              </a>
              <a href="#flujo">
                {"Cómo funciona"}
              </a>
              <a href="#grupos">
                {"Grupos"}
              </a>
              <a href="#preguntas">
                {"Preguntas"}
              </a>
            </nav>
            {" "}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <a href="/acceso" style={{ color: "#3B4658", fontSize: "14px" }}>
                {"Ingresar"}
              </a>
              <a href="/crear-cuenta" style={{ display: "inline-flex", alignItems: "center", height: "38px", padding: "0 16px", borderRadius: "999px", background: "#004F9F", color: "#FFFFFF", fontSize: "14px", fontWeight: "500" }}>
                {"Crear cuenta"}
              </a>
            </div>
            {" "}
          </header>
          {" "}
        </div>
        {" "}
        <section className="wrap hero" style={{ position: "relative", display: "grid", gridTemplateColumns: "minmax(0,1.05fr) minmax(0,0.95fr)", gap: "40px", alignItems: "center", paddingTop: "70px", paddingBottom: "90px" }}>
          {" "}
          <div>
            {" "}
            <a href="#ruta" style={{ display: "inline-flex", alignItems: "center", gap: "10px", background: "#FFFFFF", border: "1px solid #E6EBF3", borderRadius: "999px", padding: "5px 6px 5px 12px", fontSize: "13px", color: "#3B4658" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#004F9F" }}>
              </span>
              {"Para investigadores de Unicamacho"}
              <span style={{ background: "#F2F5FA", borderRadius: "999px", padding: "3px 10px", color: "#0A1628", whiteSpace: "nowrap" }}>
                {"Ver la ruta"}
              </span>
            </a>
            {" "}
            <h1 className="h1" style={{ margin: "28px 0 0", fontSize: "66px", lineHeight: "1.02", fontWeight: "600", letterSpacing: "-0.05em" }}>
              {"Cada producto registrado."}
              <br />
              {"Cada campo "}
              <span style={{ position: "relative", whiteSpace: "nowrap" }}>
                {"en su lugar"}
                <svg viewBox="0 0 320 20" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", left: "0", right: "0", bottom: "-8px", width: "100%", height: "14px" }}>
                  <path d="M3 14 C 70 4, 180 2, 317 9" fill="none" stroke="#004F9F" strokeWidth="3.5" strokeLinecap="round">
                  </path>
                </svg>
              </span>
              {"."}
            </h1>
            {" "}
            <p style={{ margin: "28px 0 0", fontSize: "18px", lineHeight: "1.6", color: "#4A5568", maxWidth: "520px" }}>
              {"Trayecta une tus artículos, proyectos, ponencias y cursos en una sola ruta, te muestra lo que le falta a cada uno y te deja todo listo para CvLAC."}
            </p>
            {" "}
            <div style={{ display: "flex", gap: "10px", marginTop: "34px", flexWrap: "wrap" }}>
              <a href="/crear-cuenta" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "48px", padding: "0 22px", borderRadius: "999px", background: "#004F9F", color: "#FFFFFF", fontWeight: "500", boxShadow: "0 14px 28px -16px rgba(0,79,159,0.9)" }}>
                {"Crear mi cuenta"}
              </a>
              <a href="#flujo" style={{ display: "inline-flex", alignItems: "center", gap: "10px", height: "48px", padding: "0 20px", borderRadius: "999px", background: "#FFFFFF", border: "1px solid #E6EBF3", color: "#0A1628", fontWeight: "500" }}>
                <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A1628", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>
                  {"▶"}
                </span>
                {"Ver el recorrido"}
              </a>
            </div>
            {" "}
          </div>
          {" "}
          <HeroRuta />
        </section>
        {" "}
        <div aria-label="Resumen" style={{ position: "relative", background: "#081220", color: "#C9D6EA", overflow: "clip", padding: "12px 0" }}>
          {" "}
          <div className="tick mono" style={{ fontSize: "12px" }}>
            {" "}
            <span>
              {"Perfil de ejemplo"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"40 registros"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"14 reportados en CvLAC"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"9 preparados"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"31 evidencias"}
            </span>
            <span style={{ color: "#5B9BFF" }}>
              {"●"}
            </span>
            <span>
              {`${grupos} grupos avalados en Unicamacho`}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"2 revistas institucionales"}
            </span>
            <span>
              {"/"}
            </span>
            {" "}
            <span>
              {"Perfil de ejemplo"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"40 registros"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"14 reportados en CvLAC"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"9 preparados"}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"31 evidencias"}
            </span>
            <span style={{ color: "#5B9BFF" }}>
              {"●"}
            </span>
            <span>
              {`${grupos} grupos avalados en Unicamacho`}
            </span>
            <span>
              {"/"}
            </span>
            <span>
              {"2 revistas institucionales"}
            </span>
            <span>
              {"/"}
            </span>
            {" "}
          </div>
          {" "}
        </div>
        {" "}
        <section className="wrap" style={{ paddingTop: "70px", textAlign: "center" }}>
          {" "}
          <p style={{ margin: "0", fontSize: "15px", color: "#4A5568" }}>
            {"Construido alrededor de las plataformas que ya usas"}
          </p>
          {" "}
          <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "20px 52px", marginTop: "26px", color: "#5F6F88", fontSize: "22px", letterSpacing: "-0.02em" }}>
            {" "}
            <span style={{ fontWeight: "600" }}>
              {"MinCiencias"}
            </span>
            <span className="mono" style={{ fontSize: "16px", alignSelf: "center" }}>
              {"CvLAC"}
            </span>
            <span style={{ fontWeight: "600" }}>
              {"GrupLAC"}
            </span>
            <span className="sf" style={{ fontStyle: "italic", fontSize: "26px" }}>
              {"Sapientía"}
            </span>
            <span className="sf" style={{ fontStyle: "italic", fontSize: "26px" }}>
              {"Actitud"}
            </span>
            <span style={{ fontWeight: "300", letterSpacing: "0.08em", fontSize: "17px", alignSelf: "center" }}>
              {"REPOSITORIO UNIAJC"}
            </span>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        {destacados.length ? <Carrusel destacados={destacados} /> : null}
        <EscenaProblema />
        <DesdeExcel />
        {" "}
        <Carrera />
        {" "}
        <section id="plataforma" className="wrap" style={{ paddingTop: "150px" }}>
          {" "}
          <div className="two" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,0.8fr)", gap: "40px", alignItems: "end" }}>
            {" "}
            <div>
              <p className="eyb">
                {"La plataforma"}
              </p>
              <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "58px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.05em" }}>
                {"Qué hace Trayecta"}
              </h2>
            </div>
            {" "}
            <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#4A5568" }}>
              {"Compara cada registro con lo que exige CvLAC, guarda tus soportes y te guía campo por campo. Tú decides cuándo reportar."}
            </p>
            {" "}
          </div>
          {" "}
          <div id="flujo" className="p-anclaje">
            <Pasos />
          </div>
        </section>
        {" "}
        <Ruta />
        {" "}
        <Copiado />
        <Roles />
        {" "}
        <Grupos />
        {" "}
        <section id="preguntas" className="wrap" style={{ paddingTop: "150px" }}>
          {" "}
          <div className="two" style={{ display: "grid", gridTemplateColumns: "minmax(0,0.7fr) minmax(0,1.3fr)", gap: "48px", alignItems: "start" }}>
            {" "}
            <div>
              <p className="eyb">
                {"Preguntas"}
              </p>
              <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "58px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.05em" }}>
                {"Preguntas, "}
                <span className="sf" style={{ fontStyle: "italic", fontWeight: "400", color: "#004F9F" }}>
                  {"respondidas."}
                </span>
              </h2>
              <p style={{ margin: "18px 0 0", fontSize: "15px", lineHeight: "1.6", color: "#4A5568", maxWidth: "300px" }}>
                {"¿Algo más? Escribe a la Decanatura Asociada de Investigaciones."}
              </p>
            </div>
            {" "}
            <div style={{ display: "grid", gap: "10px" }}>
              {" "}
              {faq.map((f: any, i_f: number) => (
                <Fragment key={i_f}>
                  {" "}
                  <div style={css(f.box)}>
                    {" "}
                    <button type="button" onClick={f.pick} aria-expanded={f.open === "true"} style={{ display: "flex", width: "100%", alignItems: "center", gap: "16px", background: "transparent", border: "0", padding: "20px 22px", cursor: "pointer", font: "inherit", color: "#0A1628", textAlign: "left" }}>
                      <span className="mono" style={{ fontSize: "12px", color: "#5F6F88" }}>
                        {f.n}
                      </span>
                      <span style={{ flex: "1", fontSize: "18px", fontWeight: "500", letterSpacing: "-0.02em" }}>
                        {f.q}
                      </span>
                      <span aria-hidden="true" style={css(f.ic)}>
                        {f.sym}
                      </span>
                    </button>
                    {" "}
                    <p style={css(f.as)}>
                      {f.a}
                    </p>
                    {" "}
                  </div>
                  {" "}
                </Fragment>
              ))}
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <Cierre primeros={primeros} />
        {" "}
        <Pie />
        {" "}
      </div>
    </div>
  );
}
