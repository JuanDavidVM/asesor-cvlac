"use client";

/**
 * Portada pública de Trayecta.
 *
 * Es la portada de la maqueta aprobada (docs/diseno, Portada.dc.html) portada
 * tal cual: mismos textos, estilos y animaciones. La lógica de las demos
 * (revisión, ruta, evidencias, grupos, preguntas) es la de la maqueta y usa
 * solo datos ilustrativos. Los enlaces llevan a las pantallas reales.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";

import "./portada.css";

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

/** Redondea a dos decimales para que el HTML del servidor y el del cliente coincidan. */
const r2 = (n: number) => Math.round(n * 100) / 100;

function useValores(): any {
  const [st, setEstado] = useState<Estado>({ w: 1, stop: 3, g: 3 });
  const set = (parcial: Estado) => setEstado((previo) => ({ ...previo, ...parcial }));
  const pausado = useRef(false);
  const ut = useRef<number | undefined>(undefined);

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
    const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = reducir
      ? undefined
      : window.setInterval(() => {
          if (!pausado.current) setEstado((previo) => ({ ...previo, w: (previo.w + 1) % 4 }));
        }, 2600);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(ut.current);
      window.removeEventListener("scroll", alDesplazar);
    };
  }, []);

  // ---- Lógica de la maqueta, sin cambios salvo el acceso al estado ----

    const RT: any[] = [
      ['art', 'Artículo', 'CV-0214', [['Título y autores', 1], ['Revista e ISSN', 1], ['Fecha de publicación', 1], ['DOI', 0], ['Evidencia en PDF', 0]]],
      ['pro', 'Proyecto', 'CV-0207', [['Nombre del proyecto', 1], ['Línea de investigación', 1], ['Institución', 1], ['Rol en el proyecto', 0], ['Fecha de cierre', 0]]],
      ['pon', 'Ponencia', 'CV-0199', [['Título de la ponencia', 1], ['Evento y ciudad', 1], ['Fecha', 0], ['Certificado de participación', 0]]]
    ];
    const rk = st.rt || 'art'; const R0 = RT.find(r => r[0] === rk);
    const filled = (st.rf || {})[rk] || [];
    const rtypes = RT.map(([k, l]) => ({ l, sel: k === rk ? 'true' : 'false', pick: () => set({ rt: k }),
      st: 'border:1px solid ' + (k === rk ? '#004F9F' : '#E6EBF3') + ';cursor:pointer;font:inherit;font-size:13px;height:34px;padding:0 14px;border-radius:999px;transition:all .2s;' + (k === rk ? 'background:#004F9F;color:#FFFFFF;box-shadow:0 10px 20px -12px rgba(0,79,159,0.8)' : 'background:#FFFFFF;color:#3B4658') }));
    const checks = R0[3].map(([t, ok0]: any[], i: number) => { const ok = ok0 || filled.includes(i); const fresh = !ok0 && ok;
      return { t, on: ok ? 'true' : 'false', s: fresh ? 'Completado' : ok ? 'Completo' : 'Falta', m: ok ? '✓' : '',
        pick: () => { if (ok0) return; const cur = Object.assign({}, st.rf || {}); const arr = (cur[rk] || []).slice(); const j = arr.indexOf(i); if (j >= 0) arr.splice(j, 1); else arr.push(i); cur[rk] = arr; set({ rf: cur }); },
        row: 'display:flex;width:100%;justify-content:space-between;align-items:center;padding:11px 16px;border:0;border-top:1px solid #F2F5FA;font:inherit;font-size:13px;color:#0A1628;text-align:left;transition:background .25s;cursor:' + (ok0 ? 'default' : 'pointer') + ';background:' + (fresh ? '#F1F7FE' : 'transparent'),
        box: 'width:18px;height:18px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;transition:all .25s;' + (ok ? 'background:#004F9F;color:#FFFFFF' : 'border:1.5px solid #004F9F'),
        ss: 'font-size:10px;color:' + (fresh ? '#004F9F' : ok ? '#8394B0' : '#004F9F') }; });
    const tot = R0[3].length, dn = checks.filter((c: any) => c.on === 'true').length, rpct = Math.round(dn / tot * 100), ready = dn === tot;
    const rv = { total: tot, done: dn, code: R0[2], ready, dirty: filled.length > 0, reset: () => { const cur = Object.assign({}, st.rf || {}); cur[rk] = []; set({ rf: cur }); },
      title: ready ? 'Listo para copiar a CvLAC' : 'Faltan ' + (tot - dn) + ' ' + (tot - dn === 1 ? 'campo' : 'campos'),
      sub: ready ? 'Todos los campos que exige CvLAC están completos.' : 'Trayecta te muestra exactamente qué le falta a este ' + R0[1].toLowerCase() + '.',
      state: ready ? 'Completo' : 'Revisando',
      st: 'font-size:10px;display:flex;align-items:center;gap:6px;color:' + (ready ? '#0A7A4B' : '#004F9F'),
      dot: ready ? 'width:8px;height:8px;border-radius:50%;background:#12A06A' : 'width:12px;height:12px;border-radius:50%;border:2px solid #D3E1F4;border-top-color:#004F9F;animation:spin 1s linear infinite;display:inline-block',
      ring: 'width:66px;height:66px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:background .4s;background:conic-gradient(' + (ready ? '#12A06A' : '#004F9F') + ' ' + rpct + '%,#E3EBF6 0)' };
    const W: any[] = [['Registra','Carga cada producto una vez, con los campos que su categoría exige en CvLAC.'],['Revisa','Trayecta compara el registro con las reglas de CvLAC y te dice exactamente qué falta.'],['Prepara','Adjunta la evidencia y deja los campos listos para copiar, en el orden de CvLAC.'],['Reporta','Cuando lo veas guardado en CvLAC, márcalo como reportado. Queda tu historial.']];
    const k = st.w;
    const words = W.map(([t], i) => { const on = i === k; const g = on ? '0px' : '14px'; const o = on ? 1 : 0;
      const b = (pos: string) => pos + 'border-width:0;opacity:' + o + ';';
      return { t, on: on ? 'true' : 'false', pick: () => { pausado.current = true; set({ w: i }); },
        st: 'background:transparent;border:0;cursor:pointer;font:inherit;letter-spacing:inherit;color:' + (on ? '#0A1628' : '#B8C4D6') + ';filter:' + (on ? 'none' : 'blur(3px)'),
        b1: b('left:-' + g + ';top:-' + g + ';') + 'border-top-width:3px;border-left-width:3px;',
        b2: b('right:-' + g + ';top:-' + g + ';') + 'border-top-width:3px;border-right-width:3px;',
        b3: b('left:-' + g + ';bottom:-' + g + ';') + 'border-bottom-width:3px;border-left-width:3px;',
        b4: b('right:-' + g + ';bottom:-' + g + ';') + 'border-bottom-width:3px;border-right-width:3px;' }; });

    const stc: any = { Reportado:['#EAF2FB','#004F9F','#004F9F'], Preparado:['#F2F5FA','#3B4658','#7FA9DB'], Pendiente:['#FFFFFF','#4A5568','#C3CCDA'] };
    const timeline = ([['2019','Maestría en Ing. de Software','Reportado'],['2021','Artículo · revista indexada','Reportado'],['2022','Curso de analítica de datos','Reportado'],['2023','Proyecto alertas tempranas','Pendiente'],['2025','Prototipo app accesible','Preparado'],['2026','Ponencia semilleros','Pendiente'],['2026','Artículo · Sapientía','Preparado']] as any[])
      .map(([y, t, s]) => ({ y, t, s,
        st: 'display:inline-flex;align-items:center;gap:6px;font-size:11px;border-radius:999px;padding:3px 9px;white-space:nowrap;background:' + stc[s][0] + ';color:' + stc[s][1] + ';border:1px solid ' + (s === 'Pendiente' ? '#E6EBF3' : stc[s][0]),
        sd: 'width:6px;height:6px;border-radius:50%;display:inline-block;background:' + stc[s][2],
        dot: 'width:10px;height:10px;border-radius:50%;flex-shrink:0;position:relative;left:10px;margin-right:10px;border:2px solid #F7F9FC;background:' + stc[s][2] }));
    const bars = Array.from({ length: 20 }, (_, i: number) => 'flex:1;height:14px;border-radius:4px;background:' + ([3, 9, 15].includes(i) ? '#C3CCDA' : '#004F9F'));

    const P: any[] = [[70,440],[340,320],[570,350],[810,200],[1050,260],[1120,110]];
    const S: any[] = [
      ['Formación',4,4,'Institución, programa, nivel y fechas. Si sigue en curso, Trayecta no te pide fecha de cierre.'],
      ['Producción bibliográfica',9,11,'Título, revista o editorial, ISSN o ISBN, DOI y fecha, validados según el tipo de producto.'],
      ['Producción técnica',2,3,'Tipo de producto, descripción, institución y el soporte que lo evidencia.'],
      ['Proyectos',2,5,'Nombre, objetivo, línea, institución, rol y estado: planificado, en desarrollo o finalizado.'],
      ['Apropiación social',3,9,'Eventos y divulgación con su fecha y, si aplica, el proyecto al que pertenecen.'],
      ['Experiencia',3,8,'Organización, cargo, funciones y fechas. Si es tu cargo actual, márcalo como vigente.']
    ];
    const cur = st.stop;
    const segs = ['M70 440', 'C 210 440, 230 320, 340 320', 'S 480 400, 570 350', 'S 710 180, 810 200', 'S 970 350, 1050 260', 'S 1110 140, 1120 110'];
    const routeDone = segs.slice(0, cur + 1).join(' ');
    const stops = P.map((p, i) => { const on = i === cur; const pct = Math.round(S[i][1] / S[i][2] * 100); const full = pct === 100; const below = p[1] < 300;
      return { n: '0' + (i + 1), name: S[i][0].replace('Producción ', ''), cnt: S[i][1] + ' / ' + S[i][2], on: on ? 'true' : 'false', label: 'Parada 0' + (i + 1) + ': ' + S[i][0] + ', ' + S[i][1] + ' de ' + S[i][2] + ' listos', pick: () => set({ stop: i }),
        st: 'left:' + r2(p[0] / 11.8) + '%;top:' + r2(p[1] / 5.4) + '%;background:conic-gradient(' + (on ? '#004F9F' : full ? '#0A1628' : '#3D7BD9') + ' ' + pct + '%,' + (on ? '#BFD4EE' : '#DCE5F2') + ' 0);' + (on ? 'box-shadow:0 0 0 10px rgba(0,79,159,0.12),0 18px 30px -12px rgba(0,79,159,0.8)' : 'box-shadow:0 8px 18px -12px rgba(0,40,90,0.5)'),
        in: 'width:100%;height:100%;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--font-geist-mono),monospace;font-size:11px;transition:all .3s;' + (on ? 'background:#004F9F;color:#FFFFFF' : full ? 'background:#0A1628;color:#FFFFFF' : 'background:#FFFFFF;color:#0A1628'),
        lab: 'position:absolute;left:50%;transform:translateX(-50%);' + (below ? 'top:62px' : 'bottom:62px') + ';white-space:nowrap;font-family:var(--font-geist-mono),monospace;font-size:9.5px;letter-spacing:0.08em;text-transform:uppercase;color:' + (on ? '#004F9F' : '#3B4658') + ';opacity:' + (on ? 0 : 1) + ';transition:opacity .3s;pointer-events:none;text-align:center' }; });
    const cp = P[cur];
    const left = r2(Math.min(Math.max(cp[0] / 11.8, 17), 76));
    const above = cp[1] > 270;
    const pct = Math.round(S[cur][1] / S[cur][2] * 100);
    const card = { n: '0' + (cur + 1), t: S[cur][0], count: S[cur][1] + ' de ' + S[cur][2] + ' listos', d: S[cur][3],
      bar: 'height:6px;border-radius:9px;background:linear-gradient(90deg,#3D7BD9,#004F9F);width:' + pct + '%',
      pos: 'position:absolute;width:340px;transform:translateX(-50%);left:' + left + '%;' + (above ? 'top:' + r2(cp[1] / 5.4 - 58) + '%' : 'top:' + r2(cp[1] / 5.4 + 9) + '%') + ';background:#FFFFFF;border:1px solid #E6EBF3;border-radius:20px;padding:18px 20px;box-shadow:0 30px 60px -30px rgba(0,40,90,0.45)' };

    const G: any[] = [['Anudamientos','A'],['GICES','B'],['GISAP','B'],['GRINTIC','B'],['GIP','B'],['INTELIGO','C'],['GISCBa','C'],['GAYA','C'],['Communitas Sinergia','C'],['I2S','?']];
    const cx = 350, cy = 320;
    const ring: any = { A: [150, 122], B: [228, 186], C: [300, 262], '?': [300, 262] };
    const ang: any[] = [-90, -35, 35, 145, 215, 112, 62, 175, -125, -58];
    const pos: any[] = G.map(([, c], i) => { const r = ring[c]; const t = ang[i] * Math.PI / 180; return [cx + r[0] * Math.cos(t), cy + r[1] * Math.sin(t)]; });
    const curve = ([x, y]: any[]) => { const mx = (cx + x) / 2 + (y - cy) * 0.16, my = (cy + y) / 2 - (x - cx) * 0.16; return 'M' + cx + ' ' + cy + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1); };
    const spokes = pos.map(curve).join(' ');
    const sp = pos[st.g];
    const look = (c: string) => c === 'A' ? 'background:#FFFFFF;color:#081220' : c === 'B' ? 'background:#5B9BFF;color:#081220' : c === 'C' ? 'background:transparent;color:#9CC3FF;box-shadow:inset 0 0 0 1.5px #9CC3FF' : 'background:transparent;color:#9CB4D8;border:1.5px dashed #9CB4D8';
    const nodes = G.map(([n, c], i) => { const on = i === st.g; return { n, c, s: n.split(' ')[0], on: on ? 'true' : 'false', pick: () => set({ g: i }),
      dot: 'width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;' + look(c),
      st: 'left:' + r2(pos[i][0] / 7) + '%;top:' + r2(pos[i][1] / 6.4) + '%;color:#FFFFFF;background:' + (on ? 'rgba(91,155,255,0.35)' : 'rgba(255,255,255,0.07)') + ';box-shadow:' + (on ? '0 0 0 1.5px #9CC3FF,0 0 30px rgba(91,155,255,0.6)' : 'inset 0 0 0 1px rgba(255,255,255,0.14)') + ';backdrop-filter:blur(8px)' }; });
    const SG = G[st.g];
    const sel = { n: SG[0], c: SG[1], idx: String(st.g + 1).padStart(2, '0'),
      cat: SG[1] === '?' ? 'Categoría por confirmar · grupo avalado por la institución' : 'Categoría ' + SG[1] + ' · grupo avalado por la institución',
      badge: 'width:60px;height:60px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-instrument),Georgia,serif;font-size:42px;font-style:italic;flex-shrink:0;' + look(SG[1]) };

    const FQ: any[] = [
      ['¿Trayecta se conecta con CvLAC?','No. Trayecta no envía nada a MinCiencias. Te deja cada registro listo y en el orden de CvLAC para que lo cargues tú, sin errores.'],
      ['¿Quién puede ver mis registros?','Solo tú. Cada registro, evidencia y recordatorio está aislado por propietario.'],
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
    const EF: any[] = [['PDF','articulo-final.pdf','CV-0214 · artículo en Sapientía'],['JPG','certificado.jpg','CV-0151 · curso de analítica'],['PDF','constancia-ponencia.pdf','CV-0199 · ponencia semilleros']];
    if (st.up === 2) EF.push(['PDF','acta-evento.pdf','CV-0176 · taller de escritura']);
    const evOpen = !!st.evo; const es = st.es === undefined ? 0 : st.es;
    const fan: any[] = [[-84, -60, -11], [-50, -88, 2], [-16, -62, 12], [-50, -42, -3]];
    const papers = EF.map(([ext, n], i) => { const on = i === es; const f = fan[i];
      const t = evOpen ? 'translate(' + f[0] + '%,' + (f[1] - (on ? 10 : 0)) + 'px) rotate(' + f[2] + 'deg)' : 'translate(' + (-62 + i * 8) + '%,' + (-26 - i * 4) + 'px) rotate(' + (-6 + i * 5) + 'deg)';
      return { ext, n, label: 'Ver ' + n, pick: () => set({ es: i, evo: true }),
        st: 'bottom:20px;z-index:' + (on ? 5 : 2 + i) + ';transform:' + t + ';' + (on && evOpen ? 'box-shadow:0 0 0 2px #004F9F,0 14px 24px -12px rgba(0,40,90,0.6)' : '') }; });
    const files = EF.map(([ext, n, reg], i) => { const on = i === es; return { ext, n, reg, on: on ? 'true' : 'false', pick: () => set({ es: i, evo: true }),
      st: 'display:flex;align-items:center;gap:10px;width:100%;border-radius:12px;padding:7px 10px;cursor:pointer;font:inherit;color:#0A1628;transition:all .25s;border:1px solid ' + (on ? '#9CC3FF' : '#E6EBF3') + ';background:' + (on ? '#F4F8FD' : '#FFFFFF'),
      badge: 'flex-shrink:0;width:30px;height:30px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-geist-mono),monospace;font-size:9px;' + (on ? 'background:#004F9F;color:#FFFFFF' : 'background:#EAF2FB;color:#004F9F') }; });
    const evx = { papers, files, evOpen: evOpen ? 'true' : 'false', evCount: EF.length,
      toggleEv: () => set({ evo: !evOpen }),
      flapTxt: evOpen ? 'Cerrar' : 'Abrir',
      flapSt: 'position:absolute;left:50%;bottom:0;width:190px;height:84px;margin-left:-95px;border:0;cursor:pointer;z-index:8;display:flex;align-items:flex-end;justify-content:flex-end;padding:10px 12px;border-radius:12px;background:linear-gradient(160deg,#3D7BD9,#004F9F);transform-origin:bottom;transition:transform .55s cubic-bezier(.22,1,.36,1);box-shadow:inset 0 1px 0 rgba(255,255,255,0.35),0 -6px 16px -10px rgba(0,0,0,0.4);transform:' + (evOpen ? 'rotateX(-38deg)' : 'none'),
      uploading: st.up === 1, canUpload: !st.up,
      upload: () => { set({ up: 1, evo: true }); ut.current = window.setTimeout(() => set({ up: 2, es: 3 }), 1400); } };
    return { rtypes, rv, checks, words, wdesc: W[k][1], timeline, bars, stops, routeDone, card, spokes, selSpoke: curve(sp), nodes, sel, faq, ...evx,
      navSt: 'display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 auto;transition:max-width .45s cubic-bezier(.22,1,.36,1),height .45s cubic-bezier(.22,1,.36,1),background .35s,box-shadow .35s,border-color .35s,padding .45s;border-radius:999px;' + (st.sc ? 'max-width:1080px;height:60px;padding:0 8px 0 20px;background:rgba(255,255,255,0.78);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);border:1px solid rgba(214,225,240,0.9);box-shadow:inset 0 1px 0 #FFFFFF,0 22px 44px -26px rgba(0,40,90,0.45)' : 'max-width:1240px;height:78px;padding:0 32px;background:rgba(255,255,255,0);border:1px solid rgba(214,225,240,0);box-shadow:none') };
}

export function Portada() {
  const { rtypes, rv, checks, words, wdesc, timeline, bars, stops, routeDone, card, spokes, selSpoke, nodes, sel, faq, papers, files, evOpen, evCount, toggleEv, flapTxt, flapSt, uploading, canUpload, upload, navSt } = useValores();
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
              <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
                <rect width="30" height="30" rx="9" fill="#004F9F">
                </rect>
                <path d="M6 21 C 10 21, 11 11, 15.5 11 S 21 17, 24 11" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round">
                </path>
                <circle cx="24" cy="11" r="2.6" fill="#FFFFFF">
                </circle>
              </svg>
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
                <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A1628", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "9px" }}>
                  {"▶"}
                </span>
                {"Ver el recorrido"}
              </a>
            </div>
            {" "}
          </div>
          {" "}
          <div className="card rcard" style={{ padding: "18px 18px 0", boxShadow: "0 40px 80px -40px rgba(0,40,90,0.35)" }}>
            {" "}
            <div style={{ display: "flex", justifyContent: "space-between" }} className="mono">
              <span style={{ fontSize: "10px", color: "#3B4658" }}>
                <span style={{ color: "#004F9F" }}>
                  {"●"}
                </span>
                {" Ruta CvLAC · perfil de ejemplo"}
              </span>
              <span style={{ fontSize: "10px", color: "#8394B0", whiteSpace: "nowrap" }}>
                {"Parada 4 / 6"}
              </span>
            </div>
            {" "}
            <svg viewBox="0 0 440 300" style={{ width: "100%", height: "auto", display: "block", marginTop: "8px" }} role="img" aria-label="Ruta de seis paradas, tres completadas, la cuarta en curso">
              <path d="M60 250 C 20 214, 28 152, 70 132 S 124 72, 180 66 S 290 40, 330 80 S 412 164, 380 222 S 262 282, 200 252" fill="none" stroke="#D3E1F4" strokeWidth="2" strokeDasharray="4 6">
              </path>
              <path d="M60 250 C 20 214, 28 152, 70 132 S 124 72, 180 66 S 290 40, 330 80" fill="none" stroke="#004F9F" strokeWidth="2.4" strokeLinecap="round">
              </path>
              <g fill="#004F9F" stroke="#FFFFFF" strokeWidth="2">
                <circle cx="60" cy="250" r="5.5">
                </circle>
                <circle cx="70" cy="132" r="5.5">
                </circle>
                <circle cx="180" cy="66" r="5.5">
                </circle>
              </g>
              <circle cx="330" cy="80" r="13" fill="#004F9F" opacity="0.12">
              </circle>
              <circle cx="330" cy="80" r="7" fill="#FFFFFF" stroke="#004F9F" strokeWidth="2.4">
              </circle>
              <circle cx="330" cy="80" r="2.6" fill="#004F9F">
              </circle>
              <g fill="#FFFFFF" stroke="#9AA6BA" strokeWidth="1.6">
                <circle cx="380" cy="222" r="5">
                </circle>
                <circle cx="200" cy="252" r="5">
                </circle>
              </g>
              <g fontFamily="var(--font-geist-mono)" fontSize="9" fill="#5A6E8F" letterSpacing="1">
                <text x="74" y="266">
                  {"FOR"}
                </text>
                <text x="84" y="136">
                  {"BIB"}
                </text>
                <text x="180" y="52" textAnchor="middle">
                  {"TEC"}
                </text>
                <text x="344" y="70" fill="#004F9F">
                  {"PRO"}
                </text>
                <text x="394" y="226">
                  {"APS"}
                </text>
                <text x="200" y="274" textAnchor="middle">
                  {"EXP"}
                </text>
              </g>
              <path d="M300 112 L326 88" stroke="#004F9F" strokeWidth="1" strokeDasharray="2 3">
              </path>
              <g>
                <rect x="196" y="112" width="134" height="26" rx="13" fill="#FFFFFF" stroke="#E6EBF3">
                </rect>
                <circle cx="211" cy="125" r="3.5" fill="#004F9F">
                </circle>
                <text x="221" y="129" fontFamily="var(--font-geist)" fontSize="11" fill="#0A1628">
                  {"Faltan 2 campos"}
                </text>
              </g>
            </svg>
            {" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", borderTop: "1px solid #EEF2F7", margin: "0 -18px" }}>
              <div style={{ padding: "14px 18px" }}>
                <div className="mono" style={{ fontSize: "9px", color: "#8394B0" }}>
                  {"Preparado"}
                </div>
                <div style={{ fontSize: "24px", fontWeight: "600", letterSpacing: "-0.03em", marginTop: "4px" }}>
                  {"58%"}
                </div>
              </div>
              <div style={{ padding: "14px 18px", borderLeft: "1px solid #EEF2F7" }}>
                <div className="mono" style={{ fontSize: "9px", color: "#8394B0" }}>
                  {"Pendientes"}
                </div>
                <div style={{ fontSize: "24px", fontWeight: "600", letterSpacing: "-0.03em", marginTop: "4px" }}>
                  {"17"}
                </div>
              </div>
              <div style={{ padding: "14px 18px", borderLeft: "1px solid #EEF2F7" }}>
                <div className="mono" style={{ fontSize: "9px", color: "#8394B0" }}>
                  {"Reportados"}
                </div>
                <div style={{ fontSize: "24px", fontWeight: "600", letterSpacing: "-0.03em", marginTop: "4px" }}>
                  {"14"}
                </div>
              </div>
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <div aria-label="Resumen" style={{ position: "relative", background: "#081220", color: "#C9D6EA", overflow: "clip", padding: "12px 0" }}>
          {" "}
          <div className="tick mono" style={{ fontSize: "11px" }}>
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
              {"10 grupos avalados en Unicamacho"}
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
              {"10 grupos avalados en Unicamacho"}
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
          <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "20px 52px", marginTop: "26px", color: "#8394B0", fontSize: "22px", letterSpacing: "-0.02em" }}>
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
        <section aria-label="El problema" className="wrap" style={{ paddingTop: "130px" }}>
          {" "}
          <div className="two" style={{ display: "grid", gridTemplateColumns: "minmax(0,0.85fr) minmax(0,1.15fr)", gap: "48px", alignItems: "start" }}>
            {" "}
            <div>
              {" "}
              <p className="eyb">
                {"El problema"}
              </p>
              {" "}
              <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "52px", lineHeight: "1.02", fontWeight: "600", letterSpacing: "-0.05em" }}>
                {"Investigas todo el año. "}
                <span style={{ color: "#A9B6CA" }}>
                  {"Tu CvLAC se queda atrás."}
                </span>
              </h2>
              {" "}
              <p style={{ margin: "22px 0 0", fontSize: "17px", lineHeight: "1.6", color: "#4A5568", maxWidth: "440px" }}>
                {"Los productos se pierden entre correos, carpetas y certificados. Cuando llega la convocatoria de medición, reconstruir dos años de trabajo toma semanas."}
              </p>
              {" "}
              <div style={{ display: "flex", gap: "22px", marginTop: "28px", flexWrap: "wrap", fontSize: "13px", color: "#3B4658" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#004F9F" }}>
                  </span>
                  {"Reportado"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#7FA9DB" }}>
                  </span>
                  {"Preparado"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#C3CCDA" }}>
                  </span>
                  {"Pendiente"}
                </span>
              </div>
              {" "}
            </div>
            {" "}
            <div className="collage" style={{ position: "relative", height: "520px" }}>
              {" "}
              <div aria-hidden="true" className="hs" style={{ position: "absolute", left: "14px", top: "10px", bottom: "10px", width: "1px", background: "linear-gradient(#D3E1F4,#E6EBF3 70%,transparent)" }}>
              </div>
              {" "}
              <div className="fl" style={{ left: "0", top: "0", width: "340px", display: "flex", flexDirection: "column", gap: "10px" }}>
                {" "}
                {timeline.map((t: any, i_t: number) => (
                  <Fragment key={i_t}>
                    {" "}
                    <div className="tlr" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <span style={css(t.dot)}>
                      </span>
                      <span className="ui" style={{ flex: "1", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "9px 12px", borderRadius: "12px", fontSize: "12.5px" }}>
                        <span style={{ display: "flex", gap: "8px", minWidth: "0" }}>
                          <span className="mono" style={{ color: "#9AA6BA", letterSpacing: "0.04em" }}>
                            {t.y}
                          </span>
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {t.t}
                          </span>
                        </span>
                        <span style={css(t.st)}>
                          <span style={css(t.sd)}>
                          </span>
                          {t.s}
                        </span>
                      </span>
                    </div>
                    {" "}
                  </Fragment>
                ))}
                {" "}
              </div>
              {" "}
              <div className="fl ui pcard" style={{ "--dy": "10px", left: "366px", top: "0", width: "270px", padding: "14px 16px" } as CSSProperties}>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#4A5568" }}>
                  <span style={{ fontSize: "11px", borderRadius: "999px", padding: "2px 9px", background: "#EEF2F8", color: "#3B4658" }}>
                    {"Sin reportar"}
                  </span>
                  {"hace 8 meses"}
                </div>
                {" "}
                <div style={{ fontSize: "14px", fontWeight: "500", marginTop: "8px", lineHeight: "1.4" }}>
                  {"Ponencia en encuentro regional de semilleros"}
                </div>
                {" "}
                <div style={{ height: "4px", borderRadius: "9px", background: "#EEF2F8", marginTop: "12px" }}>
                  <div style={{ width: "30%", height: "4px", borderRadius: "9px", background: "#7FA9DB" }}>
                  </div>
                </div>
                {" "}
              </div>
              {" "}
              <div className="fl pcard" style={{ "--dy": "24px", left: "352px", top: "132px", width: "290px", borderRadius: "16px", background: "#081220", color: "#E6EBF3", padding: "14px 16px", boxShadow: "0 24px 50px -24px rgba(8,18,32,0.7)" } as CSSProperties}>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between" }} className="mono">
                  <span style={{ fontSize: "10px", color: "#7D8BA3" }}>
                    {"Guía CvLAC"}
                  </span>
                  <span style={{ fontSize: "10px", color: "#7D8BA3" }}>
                    {"paso 3/5"}
                  </span>
                </div>
                {" "}
                <div style={{ fontFamily: "var(--font-geist-mono),monospace", fontSize: "12px", marginTop: "10px", lineHeight: "1.8" }}>
                  <span style={{ color: "#7D8BA3" }}>
                    {"›"}
                  </span>
                  {" Producción bibliográfica"}
                  <br />
                  <span style={{ color: "#7D8BA3" }}>
                    {"›"}
                  </span>
                  {" Artículos › Nuevo"}
                  <br />
                  <span style={{ color: "#5B9BFF" }}>
                    {"› Pega: ISSN 2805-9204"}
                  </span>
                </div>
                {" "}
              </div>
              {" "}
              <div className="fl ui pcard" style={{ "--dy": "8px", left: "384px", top: "272px", width: "256px", padding: "14px 16px" } as CSSProperties}>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ width: "26px", height: "26px", borderRadius: "50%", background: "#EAF2FB", color: "#004F9F", fontSize: "10px", fontWeight: "600", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                    {"DI"}
                  </span>
                  <span style={{ fontSize: "12.5px", fontWeight: "500" }}>
                    {"Decanatura de Investigaciones"}
                  </span>
                </div>
                {" "}
                <div style={{ fontSize: "12.5px", color: "#4A5568", marginTop: "8px", lineHeight: "1.5" }}>
                  {"Recuerden tener el CvLAC actualizado antes de la convocatoria de medición."}
                </div>
                {" "}
              </div>
              {" "}
              <div className="fl ui pcard" style={{ "--dy": "20px", left: "362px", top: "404px", width: "278px", padding: "14px 16px" } as CSSProperties}>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px" }}>
                  <span style={{ color: "#4A5568" }}>
                    {"Registros sin evidencia"}
                  </span>
                  <span className="mono" style={{ fontWeight: "500", letterSpacing: "0.04em" }}>
                    {"3 / 40"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", gap: "3px", marginTop: "10px" }}>
                  {bars.map((b: any, i_b: number) => (
                    <Fragment key={i_b}>
                      <span style={css(b)}>
                      </span>
                    </Fragment>
                  ))}
                </div>
                {" "}
              </div>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <section aria-label="Desde tu Excel" className="wrap" style={{ paddingTop: "140px" }}>
          {" "}
          <div className="card xlw" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.1fr)", gap: "0" }}>
            {" "}
            <div style={{ padding: "40px 36px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "26px", borderRight: "1px solid #EEF2F7" }} className="xll">
              {" "}
              <div>
                <p className="eyb">
                  {"Desde tu Excel"}
                </p>
                <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "46px", lineHeight: "1.02", fontWeight: "600", letterSpacing: "-0.05em" }}>
                  {"¿Hoy lo llevas en una hoja de cálculo? "}
                  <span className="sf" style={{ fontStyle: "italic", fontWeight: "400", color: "#004F9F" }}>
                    {"Tráela."}
                  </span>
                </h2>
                {" "}
                <p style={{ margin: "16px 0 0", fontSize: "16px", lineHeight: "1.6", color: "#4A5568", maxWidth: "460px" }}>
                  {"Muchos investigadores anotan su producción en Excel y luego la pasan a mano a CvLAC. Trayecta importa esa hoja, te dice qué le falta a cada fila y te guía al copiarla, sin volver a digitar."}
                </p>
              </div>
              {" "}
              <ol style={{ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "10px" }}>
                {" "}
                <li style={{ display: "flex", gap: "12px", alignItems: "center", fontSize: "15px" }}>
                  <span className="mono" style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#0A1628", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "10px", letterSpacing: "0" }}>
                    {"01"}
                  </span>
                  {"Sube tu .xlsx o .csv tal como está"}
                </li>
                {" "}
                <li style={{ display: "flex", gap: "12px", alignItems: "center", fontSize: "15px" }}>
                  <span className="mono" style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#004F9F", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "10px", letterSpacing: "0" }}>
                    {"02"}
                  </span>
                  {"Completa lo que CvLAC exige y tu hoja no tenía"}
                </li>
                {" "}
                <li style={{ display: "flex", gap: "12px", alignItems: "center", fontSize: "15px" }}>
                  <span className="mono" style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#FFFFFF", color: "#004F9F", boxShadow: "inset 0 0 0 1.5px #004F9F", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "10px", letterSpacing: "0" }}>
                    {"03"}
                  </span>
                  {"Copia a CvLAC campo por campo"}
                </li>
                {" "}
              </ol>
              {" "}
              <a href="/importar" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: "10px", height: "48px", padding: "0 22px", borderRadius: "999px", background: "#004F9F", color: "#FFFFFF", fontWeight: "500", boxShadow: "0 14px 28px -16px rgba(0,79,159,0.9)" }}>
                <span style={{ width: "20px", height: "20px", borderRadius: "6px", background: "#1D6F42", color: "#FFFFFF", fontSize: "10px", fontWeight: "700", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  {"X"}
                </span>
                {"Importar mi Excel"}
              </a>
              {" "}
            </div>
            {" "}
            <div style={{ position: "relative", padding: "34px 30px", background: "linear-gradient(180deg,#FBFCFE,#F2F6FC)", display: "flex", flexDirection: "column", gap: "14px", justifyContent: "center" }}>
              {" "}
              <div aria-hidden="true" style={{ border: "1px solid #CFD8E3", borderRadius: "12px", overflow: "clip", background: "#FFFFFF", fontFamily: "Arial,Helvetica,sans-serif", fontSize: "11px", color: "#333", boxShadow: "0 20px 40px -30px rgba(0,40,90,0.5)" }}>
                {" "}
                <div style={{ padding: "6px 10px", background: "#1D6F42", color: "#FFFFFF" }}>
                  {"mi-produccion-2024.xlsx"}
                </div>
                {" "}
                <div style={{ display: "grid", gridTemplateColumns: "20px 1.7fr 0.8fr 0.9fr 0.45fr", background: "#F3F4F6", color: "#666", borderBottom: "1px solid #D9DEE5" }}>
                  <span>
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Título"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Tipo"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Revista"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Año"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "grid", gridTemplateColumns: "20px 1.7fr 0.8fr 0.9fr 0.45fr", borderBottom: "1px solid #EEF0F3" }}>
                  <span style={{ padding: "4px 6px", color: "#999", background: "#F7F8FA" }}>
                    {"2"}
                  </span>
                  <span style={{ padding: "4px 6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"Análisis de deserción en primer semestre"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Artículo"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Actitud"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"2025"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "grid", gridTemplateColumns: "20px 1.7fr 0.8fr 0.9fr 0.45fr", borderBottom: "1px solid #EEF0F3" }}>
                  <span style={{ padding: "4px 6px", color: "#999", background: "#F7F8FA" }}>
                    {"3"}
                  </span>
                  <span style={{ padding: "4px 6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"Observatorio de empleabilidad"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Proyecto"}
                  </span>
                  <span style={{ padding: "4px 6px", background: "#FDECEA" }}>
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"2024"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "grid", gridTemplateColumns: "20px 1.7fr 0.8fr 0.9fr 0.45fr" }}>
                  <span style={{ padding: "4px 6px", color: "#999", background: "#F7F8FA" }}>
                    {"4"}
                  </span>
                  <span style={{ padding: "4px 6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"IA en la educación superior"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Ponencia"}
                  </span>
                  <span style={{ padding: "4px 6px" }}>
                    {"Congreso"}
                  </span>
                  <span style={{ padding: "4px 6px", background: "#FDECEA" }}>
                  </span>
                </div>
                {" "}
              </div>
              {" "}
              <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", color: "#004F9F" }}>
                <svg width="40" height="34" viewBox="0 0 40 34">
                  <path d="M20 2 V 28 M10 19 L20 30 L30 19" fill="none" stroke="#004F9F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 4">
                  </path>
                </svg>
              </div>
              {" "}
              <div className="card" style={{ padding: "6px 0", borderRadius: "16px" }}>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 14px", fontSize: "13px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#7FA9DB" }}>
                  </span>
                  <span style={{ flex: "1", minWidth: "0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"Análisis de deserción en primer semestre"}
                  </span>
                  <span style={{ fontSize: "11px", borderRadius: "999px", padding: "3px 9px", background: "#EAF2FB", color: "#004F9F", whiteSpace: "nowrap" }}>
                    {"Faltan ISSN y DOI"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 14px", fontSize: "13px", borderTop: "1px solid #F2F5FA" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#7FA9DB" }}>
                  </span>
                  <span style={{ flex: "1", minWidth: "0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"Observatorio de empleabilidad"}
                  </span>
                  <span style={{ fontSize: "11px", borderRadius: "999px", padding: "3px 9px", background: "#EAF2FB", color: "#004F9F", whiteSpace: "nowrap" }}>
                    {"Falta tu rol"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 14px", fontSize: "13px", borderTop: "1px solid #F2F5FA" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#004F9F" }}>
                  </span>
                  <span style={{ flex: "1", minWidth: "0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {"IA en la educación superior"}
                  </span>
                  <span style={{ fontSize: "11px", borderRadius: "999px", padding: "3px 9px", background: "#EAF2FB", color: "#004F9F", whiteSpace: "nowrap" }}>
                    {"Falta el certificado"}
                  </span>
                </div>
                {" "}
              </div>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <section aria-label="Tu carrera, ordenada" className="wrap" style={{ paddingTop: "130px" }}>
          {" "}
          <div className="card chartw" style={{ display: "grid", gridTemplateColumns: "minmax(0,0.75fr) minmax(0,1.25fr)", boxShadow: "0 40px 80px -50px rgba(0,40,90,0.35)" }}>
            {" "}
            <div className="chl" style={{ padding: "40px 36px", borderRight: "1px solid #EEF2F7", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "28px", position: "relative" }}>
              {" "}
              <div aria-hidden="true" className="glow" style={{ left: "-140px", bottom: "-160px", background: "radial-gradient(circle,rgba(211,227,246,0.95),rgba(211,227,246,0) 65%)" }}>
              </div>
              {" "}
              <div style={{ position: "relative" }}>
                <p className="eyb">
                  {"Con Trayecta"}
                </p>
                <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "44px", lineHeight: "1.02", fontWeight: "600", letterSpacing: "-0.05em" }}>
                  {"Tu carrera, "}
                  <span className="sf" style={{ fontStyle: "italic", fontWeight: "400", color: "#004F9F" }}>
                    {"ordenada en una línea."}
                  </span>
                </h2>
                <p style={{ margin: "16px 0 0", fontSize: "15px", lineHeight: "1.6", color: "#4A5568" }}>
                  {"Cada producto cae en su parada de CvLAC. Ves de un vistazo qué ya reportaste, qué está listo y dónde faltan datos."}
                </p>
              </div>
              {" "}
              <div style={{ position: "relative", display: "grid", gap: "10px" }}>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #EEF2F7", paddingTop: "12px" }}>
                  <span className="mono" style={{ fontSize: "10px", color: "#8394B0" }}>
                    {"Preparado"}
                  </span>
                  <span style={{ fontSize: "30px", fontWeight: "600", letterSpacing: "-0.04em" }}>
                    {"58%"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #EEF2F7", paddingTop: "12px" }}>
                  <span className="mono" style={{ fontSize: "10px", color: "#8394B0" }}>
                    {"Pendientes"}
                  </span>
                  <span style={{ fontSize: "30px", fontWeight: "600", letterSpacing: "-0.04em" }}>
                    {"17"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #EEF2F7", paddingTop: "12px" }}>
                  <span className="mono" style={{ fontSize: "10px", color: "#8394B0" }}>
                    {"Reportados"}
                  </span>
                  <span style={{ fontSize: "30px", fontWeight: "600", letterSpacing: "-0.04em" }}>
                    {"14"}
                  </span>
                </div>
                {" "}
              </div>
              {" "}
            </div>
            {" "}
            <figure style={{ margin: "0", padding: "24px 26px 18px" }}>
              {" "}
              <div style={{ display: "flex", justifyContent: "space-between" }} className="mono">
                <span style={{ fontSize: "10px", color: "#3B4658" }}>
                  <span style={{ color: "#004F9F" }}>
                    {"●"}
                  </span>
                  {" Trayectoria · perfil de ejemplo"}
                </span>
                <span className="dil" style={{ fontSize: "10px", color: "#9AA6BA" }}>
                  {"Datos ilustrativos"}
                </span>
              </div>
              {" "}
              <svg viewBox="0 0 600 410" style={{ width: "100%", height: "auto", display: "block", marginTop: "10px" }} role="img" aria-label="Trayectoria de ejemplo de 2014 a hoy con seis paradas y anotaciones de avance">
                <defs>
                  <pattern id="bgp" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M24 0H0V24" fill="none" stroke="#EEF2F8" strokeWidth="1">
                    </path>
                  </pattern>
                  <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#004F9F" stopOpacity="0.14">
                    </stop>
                    <stop offset="1" stopColor="#004F9F" stopOpacity="0">
                    </stop>
                  </linearGradient>
                </defs>
                <rect width="600" height="380" rx="12" fill="url(#bgp)">
                </rect>
                <path d="M40 340 C 110 332, 120 280, 170 272 S 250 242, 290 216 S 360 156, 410 140 S 500 76, 560 40 L560 380 L40 380Z" fill="url(#bar)">
                </path>
                <path className="draw" pathLength="1" d="M40 340 C 110 332, 120 280, 170 272 S 250 242, 290 216 S 360 156, 410 140 S 500 76, 560 40" fill="none" stroke="#004F9F" strokeWidth="2.6" strokeLinecap="round">
                </path>
                <g className="fade">
                  <g fill="#004F9F">
                    <circle cx="40" cy="340" r="5">
                    </circle>
                    <circle cx="170" cy="272" r="5">
                    </circle>
                    <circle cx="290" cy="216" r="5">
                    </circle>
                  </g>
                  <circle cx="410" cy="140" r="14" fill="#004F9F" opacity="0.12">
                  </circle>
                  <circle cx="410" cy="140" r="8" fill="#FFFFFF" stroke="#004F9F" strokeWidth="2.6">
                  </circle>
                  <circle cx="410" cy="140" r="3.2" fill="#004F9F">
                  </circle>
                  <g fill="#FFFFFF" stroke="#9AA6BA" strokeWidth="1.6">
                    <circle cx="490" cy="84" r="5">
                    </circle>
                    <circle cx="560" cy="40" r="5">
                    </circle>
                  </g>
                  <g stroke="#9AA6BA" strokeWidth="0.9" fill="none">
                    <path d="M40 340 L40 292 L76 292">
                    </path>
                    <path d="M170 272 L170 176 L204 176">
                    </path>
                    <path d="M290 216 L250 216 L250 100 L214 100">
                    </path>
                    <path d="M490 84 L540 84 L540 150">
                    </path>
                  </g>
                  <g>
                    <rect x="262" y="34" width="168" height="44" rx="12" fill="#FFFFFF" stroke="#E6EBF3">
                    </rect>
                    <path d="M410 78 L410 126" stroke="#004F9F" strokeWidth="1" strokeDasharray="2 3">
                    </path>
                    <text x="276" y="52" fontFamily="var(--font-geist-mono)" fontSize="9" letterSpacing="1" fill="#004F9F">
                      {"PARADA 04 · PROYECTOS"}
                    </text>
                    <circle cx="280" cy="65" r="3" fill="#004F9F">
                    </circle>
                    <text x="289" y="69" fontFamily="var(--font-geist)" fontSize="11" fill="#0A1628">
                      {"Faltan 2 campos"}
                    </text>
                  </g>
                  <g fontFamily="var(--font-geist-mono)" fontSize="10" fill="#0A1628" letterSpacing="1" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
                    <text x="82" y="288">
                      {"01 FORMACIÓN"}
                    </text>
                    <text x="82" y="302" fill="#8394B0">
                      {"4 / 4 · REPORTADO"}
                    </text>
                    <text x="210" y="172">
                      {"02 BIBLIOGRÁFICA"}
                    </text>
                    <text x="210" y="186" fill="#8394B0">
                      {"9 / 11 · 2 PENDIENTES"}
                    </text>
                    <text x="88" y="96">
                      {"03 TÉCNICA"}
                    </text>
                    <text x="88" y="110" fill="#8394B0">
                      {"2 / 3"}
                    </text>
                    <text x="500" y="168">
                      {"05 · 06"}
                    </text>
                    <text x="500" y="182" fill="#8394B0">
                      {"PENDIENTES"}
                    </text>
                  </g>
                  <g fontFamily="var(--font-geist-mono)" fontSize="9" fill="#9AA6BA" letterSpacing="1" textAnchor="middle">
                    <text x="40" y="402">
                      {"2014"}
                    </text>
                    <text x="170" y="402">
                      {"2017"}
                    </text>
                    <text x="290" y="402">
                      {"2019"}
                    </text>
                    <text x="410" y="402">
                      {"2023"}
                    </text>
                    <text x="490" y="402">
                      {"2025"}
                    </text>
                    <text x="560" y="402">
                      {"HOY"}
                    </text>
                  </g>
                </g>
              </svg>
              {" "}
              <figcaption className="sf" style={{ fontStyle: "italic", fontSize: "17px", color: "#0A1628", marginTop: "8px" }}>
                {"Una carrera, seis paradas."}
              </figcaption>
              {" "}
            </figure>
            {" "}
          </div>
          {" "}
        </section>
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
          <div className="bento" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,1fr)", gap: "16px", marginTop: "48px" }}>
            {" "}
            <article className="card" style={{ padding: "28px", minHeight: "540px", display: "flex", flexDirection: "column", gap: "22px" }}>
              {" "}
              <div aria-hidden="true" className="glow" style={{ right: "-80px", top: "-80px", background: "radial-gradient(circle,rgba(127,169,219,0.45),rgba(127,169,219,0) 65%)" }}>
              </div>
              {" "}
              <div style={{ position: "relative" }}>
                <span style={{ width: "36px", height: "36px", borderRadius: "10px", border: "1px solid #E6EBF3", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8.5l3 3 7-7" fill="none" stroke="#0A1628" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    </path>
                  </svg>
                </span>
                <h3 style={{ margin: "20px 0 0", fontSize: "26px", fontWeight: "600", letterSpacing: "-0.03em" }}>
                  {"Revisión contra CvLAC"}
                </h3>
                <p style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "1.6", color: "#4A5568", maxWidth: "420px" }}>
                  {"Cada registro se revisa con las reglas de su categoría. Sabes qué falta antes de abrir CvLAC."}
                </p>
              </div>
              {" "}
              <div style={{ position: "relative", display: "flex", gap: "6px", flexWrap: "wrap" }} role="tablist" aria-label="Tipo de producto">
                {" "}
                {rtypes.map((t: any, i_t: number) => (
                  <Fragment key={i_t}>
                    {" "}
                    <button type="button" role="tab" aria-selected={t.sel === "true"} onClick={t.pick} style={css(t.st)}>
                      {t.l}
                    </button>
                    {" "}
                  </Fragment>
                ))}
                {" "}
              </div>
              {" "}
              <div style={{ position: "relative", display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: "18px", alignItems: "center", border: "1px solid #E6EBF3", borderRadius: "16px", padding: "14px 16px", background: "linear-gradient(180deg,#FFFFFF,#F7FAFE)" }}>
                {" "}
                <div style={css(rv.ring)}>
                  <span style={{ width: "54px", height: "54px", borderRadius: "50%", background: "#FFFFFF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                    <b style={{ fontSize: "17px", fontWeight: "600", letterSpacing: "-0.03em" }}>
                      {rv.done}{"/"}{rv.total}
                    </b>
                    <span className="mono" style={{ fontSize: "7.5px", color: "#8394B0" }}>
                      {"campos"}
                    </span>
                  </span>
                </div>
                {" "}
                <div>
                  <div style={{ fontSize: "16px", fontWeight: "600", letterSpacing: "-0.02em" }}>
                    {rv.title}
                  </div>
                  <div style={{ fontSize: "13px", color: "#4A5568", marginTop: "3px" }}>
                    {rv.sub}
                  </div>
                </div>
                {" "}
              </div>
              {" "}
              <div style={{ position: "relative", border: "1px solid #E6EBF3", borderRadius: "16px", background: "#FBFCFE", overflow: "clip" }}>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #EEF2F7" }} className="mono">
                  <span style={{ fontSize: "10px", color: "#3B4658" }}>
                    {rv.code}{" · Revisión · "}{rv.total}{" campos"}
                  </span>
                  <span style={css(rv.st)}>
                    <span style={css(rv.dot)}>
                    </span>
                    {rv.state}
                  </span>
                </div>
                {" "}
                {checks.map((c: any, i_c: number) => (
                  <Fragment key={i_c}>
                    {" "}
                    <button type="button" onClick={c.pick} aria-pressed={c.on === "true"} style={css(c.row)}>
                      <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={css(c.box)}>
                          {c.m}
                        </span>
                        {c.t}
                      </span>
                      <span className="mono" style={css(c.ss)}>
                        {c.s}
                      </span>
                    </button>
                    {" "}
                  </Fragment>
                ))}
                {" "}
              </div>
              {" "}
              <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginTop: "auto" }}>
                <span style={{ fontSize: "12.5px", color: "#8394B0" }}>
                  {"Toca un campo pendiente para completarlo."}
                </span>
                {rv.ready ? (
                  <>
                    <a href="/copiar" style={{ display: "inline-flex", alignItems: "center", height: "36px", padding: "0 14px", borderRadius: "999px", background: "#004F9F", color: "#FFFFFF", fontSize: "13px", fontWeight: "500" }}>
                      {"Copiar a CvLAC"}
                    </a>
                  </>
                ) : null}
                {rv.dirty ? (
                  <>
                    <button type="button" onClick={rv.reset} style={{ border: "0", background: "transparent", color: "#004F9F", font: "inherit", fontSize: "13px", cursor: "pointer" }}>
                      {"Reiniciar"}
                    </button>
                  </>
                ) : null}
              </div>
              {" "}
            </article>
            {" "}
            <div style={{ display: "grid", gap: "16px" }}>
              {" "}
              <article className="card" style={{ padding: "28px", minHeight: "262px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                {" "}
                <div aria-hidden="true" className="glow" style={{ right: "-120px", bottom: "-140px", background: "radial-gradient(circle,rgba(211,227,246,0.9),rgba(211,227,246,0) 65%)" }}>
                </div>
                {" "}
                <div style={{ position: "relative" }}>
                  <h3 style={{ margin: "0", fontSize: "22px", fontWeight: "600", letterSpacing: "-0.03em" }}>
                    {"Guía CvLAC"}
                  </h3>
                  <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#4A5568" }}>
                    {"Cada dato preparado, en el campo exacto."}
                  </p>
                </div>
                {" "}
                <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "8px", alignItems: "flex-end" }}>
                  {" "}
                  <span style={{ background: "#0A1628", color: "#FFFFFF", borderRadius: "14px 14px 4px 14px", padding: "9px 13px", fontSize: "13px" }}>
                    {"¿Dónde pego el ISSN del artículo?"}
                  </span>
                  {" "}
                  <span style={{ alignSelf: "flex-start", background: "#EAF2FB", color: "#0A1628", borderRadius: "14px 14px 14px 4px", padding: "9px 13px", fontSize: "13px", maxWidth: "90%" }}>
                    {"Producción › Artículos › campo "}
                    <b style={{ fontWeight: "600" }}>
                      {"ISSN"}
                    </b>
                    {": "}
                    <span className="mono" style={{ fontSize: "11px", color: "#004F9F", letterSpacing: "0.04em" }}>
                      {"2805-9204"}
                    </span>
                  </span>
                  {" "}
                </div>
                {" "}
              </article>
              {" "}
              <article id="evidencias" className="card" style={{ padding: "26px 28px", minHeight: "262px", display: "flex", flexDirection: "column", gap: "16px" }}>
                {" "}
                <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                  <div>
                    <h3 style={{ margin: "0", fontSize: "22px", fontWeight: "600", letterSpacing: "-0.03em" }}>
                      {"Evidencias en su carpeta"}
                    </h3>
                    <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.5", color: "#4A5568" }}>
                      {"Toca la carpeta o un archivo: cada soporte está unido a su registro."}
                    </p>
                  </div>
                  <span className="mono" style={{ fontSize: "10px", color: "#8394B0", whiteSpace: "nowrap", marginTop: "6px" }}>
                    {evCount}{" soportes"}
                  </span>
                </div>
                {" "}
                <div className="evg" style={{ position: "relative", display: "grid", gridTemplateColumns: "200px minmax(0,1fr)", gap: "18px", alignItems: "end" }}>
                  {" "}
                  <div style={{ position: "relative", height: "150px", perspective: "700px" }}>
                    {" "}
                    <div aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: "0", width: "190px", height: "118px", transform: "translateX(-50%)", borderRadius: "12px", background: "#00427E" }}>
                    </div>
                    {" "}
                    <div aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: "104px", width: "76px", height: "20px", marginLeft: "-95px", borderRadius: "10px 10px 0 0", background: "#00427E" }}>
                    </div>
                    {" "}
                    {papers.map((pp: any, i_pp: number) => (
                      <Fragment key={i_pp}>
                        {" "}
                        <button type="button" className="paper" onClick={pp.pick} aria-label={pp.label} style={css(pp.st)}>
                          <span className="mono" style={{ fontSize: "8px", color: "#004F9F" }}>
                            {pp.ext}
                          </span>
                          <span style={{ display: "block", marginTop: "4px", textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {pp.n}
                          </span>
                        </button>
                        {" "}
                      </Fragment>
                    ))}
                    {" "}
                    <button type="button" onClick={toggleEv} aria-expanded={evOpen === "true"} aria-label="Abrir o cerrar la carpeta de evidencias" style={css(flapSt)}>
                      <span className="mono" style={{ fontSize: "9px", color: "rgba(255,255,255,0.85)" }}>
                        {flapTxt}
                      </span>
                    </button>
                    {" "}
                  </div>
                  {" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "0" }}>
                    {" "}
                    {files.map((f: any, i_f: number) => (
                      <Fragment key={i_f}>
                        {" "}
                        <button type="button" onClick={f.pick} aria-pressed={f.on === "true"} style={css(f.st)}>
                          <span style={css(f.badge)}>
                            {f.ext}
                          </span>
                          <span style={{ minWidth: "0", flex: "1", textAlign: "left" }}>
                            <span style={{ display: "block", fontSize: "12.5px", fontWeight: "500", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {f.n}
                            </span>
                            <span style={{ display: "block", fontSize: "11px", color: "#8394B0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {"Respalda "}{f.reg}
                            </span>
                          </span>
                        </button>
                        {" "}
                      </Fragment>
                    ))}
                    {" "}
                    {uploading ? (
                      <>
                        <div style={{ border: "1px dashed #9CC3FF", borderRadius: "12px", padding: "8px 10px", fontSize: "12px", color: "#004F9F", background: "#F4F8FD" }}>
                          {"Subiendo acta-evento.pdf…"}
                          <div style={{ height: "4px", borderRadius: "9px", background: "#DCE7F6", marginTop: "6px", overflow: "hidden" }}>
                            <div className="upbar">
                            </div>
                          </div>
                        </div>
                      </>
                    ) : null}
                    {" "}
                    {canUpload ? (
                      <>
                        <button type="button" onClick={upload} style={{ border: "1px dashed #C9D6E8", background: "transparent", borderRadius: "12px", padding: "8px 10px", font: "inherit", fontSize: "12.5px", color: "#004F9F", cursor: "pointer", textAlign: "left" }}>
                          {"+ Agregar soporte"}
                        </button>
                      </>
                    ) : null}
                    {" "}
                  </div>
                  {" "}
                </div>
                {" "}
              </article>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <section id="ruta" className="wrap" style={{ paddingTop: "150px" }}>
          {" "}
          <div className="two" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,0.7fr)", gap: "40px", alignItems: "end" }}>
            {" "}
            <div>
              <p className="eyb">
                {"La ruta"}
              </p>
              <h2 className="h2" style={{ margin: "16px 0 0", fontSize: "58px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.05em" }}>
                {"Seis paradas entre tu archivo "}
                <span className="sf" style={{ fontStyle: "italic", fontWeight: "400", color: "#004F9F" }}>
                  {"y tu CvLAC."}
                </span>
              </h2>
            </div>
            {" "}
            <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#4A5568" }}>
              {"Cada categoría de CvLAC es una parada. Toca una para ver qué pide y cuánto llevas listo."}
            </p>
            {" "}
          </div>
          {" "}
          <div className="card route" style={{ height: "540px", marginTop: "48px", background: "#FFFFFF" }}>
            {" "}
            <div aria-hidden="true" style={{ position: "absolute", inset: "0", backgroundImage: "radial-gradient(#DCE5F2 1px,transparent 1.3px)", backgroundSize: "26px 26px", WebkitMaskImage: "linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent)", maskImage: "linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent)" }}>
            </div>
            {" "}
            <svg viewBox="0 0 1180 540" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: "0", width: "100%", height: "100%" }}>
              <path d="M70 440 C 210 440, 230 320, 340 320 S 480 400, 570 350 S 710 180, 810 200 S 970 350, 1050 260 S 1110 140, 1120 110" fill="none" stroke="#C9D6E8" strokeWidth="2" strokeDasharray="5 7">
              </path>
              <defs>
                <linearGradient id="rgd" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#7FA9DB">
                  </stop>
                  <stop offset="1" stopColor="#004F9F">
                  </stop>
                </linearGradient>
              </defs>
              <path d={routeDone} fill="none" stroke="#3D7BD9" strokeWidth="12" strokeLinecap="round" opacity="0.12">
              </path>
              <path className="rdone" pathLength="1" d={routeDone} fill="none" stroke="url(#rgd)" strokeWidth="3.2" strokeLinecap="round">
              </path>
            </svg>
            {" "}
            <div className="stps">
              {" "}
              {stops.map((s: any, i_s: number) => (
                <Fragment key={i_s}>
                  {" "}
                  <button type="button" className="stp" onClick={s.pick} aria-pressed={s.on === "true"} aria-label={s.label} style={css(s.st)}>
                    <span style={css(s.in)}>
                      {s.n}
                    </span>
                    <span className="slab" style={css(s.lab)}>
                      {s.name}
                      <span style={{ display: "block", color: "#8394B0", marginTop: "2px" }}>
                        {s.cnt}
                      </span>
                    </span>
                  </button>
                  {" "}
                </Fragment>
              ))}
              {" "}
            </div>
            {" "}
            <div className="rc" style={css(card.pos)}>
              {" "}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }} className="mono">
                <span style={{ fontSize: "10px", color: "#004F9F" }}>
                  {"Parada "}{card.n}
                </span>
                <span style={{ fontSize: "10px", color: "#8394B0" }}>
                  {card.count}
                </span>
              </div>
              {" "}
              <div style={{ fontSize: "24px", fontWeight: "600", letterSpacing: "-0.035em", marginTop: "10px" }}>
                {card.t}
              </div>
              {" "}
              <p style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#4A5568" }}>
                {card.d}
              </p>
              {" "}
              <div style={{ height: "6px", borderRadius: "9px", background: "#EEF2F8", marginTop: "14px", overflow: "hidden" }}>
                <div style={css(card.bar)}>
                </div>
              </div>
              {" "}
              <a href="/acceso" style={{ display: "inline-flex", alignItems: "center", marginTop: "14px", fontSize: "13px", fontWeight: "500" }}>
                {"Abrir en mi panel"}
              </a>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <section id="flujo" className="wrap" style={{ paddingTop: "150px", textAlign: "center" }}>
          {" "}
          <p className="eyb" style={{ justifyContent: "center" }}>
            {"El flujo"}
          </p>
          {" "}
          <div className="tfw" style={{ marginTop: "28px", fontSize: "76px", fontWeight: "600", letterSpacing: "-0.05em", lineHeight: "1.1", display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "4px 10px" }}>
            {" "}
            {words.map((w: any, i_w: number) => (
              <Fragment key={i_w}>
                {" "}
                <button type="button" className="tf" onClick={w.pick} aria-pressed={w.on === "true"} style={css(w.st)}>
                  <span className="br" style={css(w.b1)}>
                  </span>
                  <span className="br" style={css(w.b2)}>
                  </span>
                  <span className="br" style={css(w.b3)}>
                  </span>
                  <span className="br" style={css(w.b4)}>
                  </span>
                  {w.t}
                </button>
                {" "}
              </Fragment>
            ))}
            {" "}
          </div>
          {" "}
          <p style={{ margin: "26px auto 0", fontSize: "18px", lineHeight: "1.6", color: "#4A5568", maxWidth: "560px", minHeight: "58px" }}>
            {wdesc}
          </p>
          {" "}
        </section>
        {" "}
        <section aria-label="Lo que nadie más hace" style={{ background: "#F7F9FC", padding: "130px 0 40px" }}>
          {" "}
          <div style={{ maxWidth: "1240px", margin: "0 auto", padding: "0 32px" }}>
            {" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))", gap: "40px", alignItems: "center" }}>
              {" "}
              <div>
                {" "}
                <p style={{ margin: "0", fontFamily: "var(--font-geist-mono),monospace", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "11px", color: "#004F9F" }}>
                  {"Lo que nadie más hace"}
                </p>
                {" "}
                <h2 style={{ margin: "16px 0 0", fontFamily: "var(--font-geist),system-ui,sans-serif", fontWeight: "600", letterSpacing: "-0.05em", fontSize: "58px", lineHeight: "1", color: "#0A1628" }}>
                  {"Copiar a CvLAC, "}
                  <span style={{ color: "#004F9F" }}>
                    {"campo por campo."}
                  </span>
                </h2>
                {" "}
                <p style={{ margin: "20px 0 0", fontSize: "17px", lineHeight: "1.65", color: "#4A5568", maxWidth: "480px" }}>
                  {"Tus datos preparados a un lado y el formulario de CvLAC al otro, en el mismo orden. Copias, pegas, avanzas y al final confirmas que quedó reportado. Sin errores de digitación."}
                </p>
                {" "}
                <a href="/copiar" style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "28px", height: "48px", padding: "0 22px", borderRadius: "999px", background: "#004F9F", color: "#FFFFFF", fontWeight: "500" }}>
                  {"Probar Trayecta"}
                </a>
                {" "}
              </div>
              {" "}
              <a href="/copiar" aria-label="Abrir el prototipo de Copiar a CvLAC" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 44px minmax(0,1fr)", alignItems: "center", color: "#0A1628" }}>
                {" "}
                <span style={{ display: "flex", flexDirection: "column", gap: "8px", background: "#FFFFFF", border: "1px solid #E6EBF3", borderRadius: "24px", padding: "16px", boxShadow: "0 30px 60px -40px rgba(0,40,90,0.45)" }}>
                  {" "}
                  <span style={{ fontFamily: "var(--font-geist-mono),monospace", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "9px", color: "#4A5568" }}>
                    {"Trayecta · preparado"}
                  </span>
                  {" "}
                  <span style={{ display: "flex", justifyContent: "space-between", gap: "8px", border: "1px solid #E6EBF3", borderRadius: "10px", padding: "8px 10px", fontSize: "12px" }}>
                    <span>
                      {"Título"}
                    </span>
                    <span style={{ color: "#4A5568" }}>
                      {"Pegado ✓"}
                    </span>
                  </span>
                  {" "}
                  <span style={{ display: "flex", justifyContent: "space-between", gap: "8px", border: "1px solid #004F9F", background: "#EAF2FB", borderRadius: "10px", padding: "8px 10px", fontSize: "12px", fontWeight: "500" }}>
                    <span>
                      {"Revista · Sapientía"}
                    </span>
                    <span style={{ background: "#004F9F", color: "#FFFFFF", borderRadius: "999px", padding: "1px 8px", fontSize: "11px" }}>
                      {"Copiar"}
                    </span>
                  </span>
                  {" "}
                  <span style={{ display: "flex", justifyContent: "space-between", gap: "8px", border: "1px solid #E6EBF3", borderRadius: "10px", padding: "8px 10px", fontSize: "12px" }}>
                    <span>
                      {"ISSN · 2805-9204"}
                    </span>
                    <span style={{ color: "#4A5568" }}>
                      {"Copiar"}
                    </span>
                  </span>
                  {" "}
                  <span style={{ display: "flex", justifyContent: "space-between", gap: "8px", border: "1px solid #E6EBF3", borderRadius: "10px", padding: "8px 10px", fontSize: "12px" }}>
                    <span>
                      {"DOI"}
                    </span>
                    <span style={{ color: "#4A5568" }}>
                      {"Copiar"}
                    </span>
                  </span>
                  {" "}
                </span>
                {" "}
                <svg viewBox="0 0 44 160" preserveAspectRatio="none" aria-hidden="true" style={{ width: "44px", height: "160px" }}>
                  <path d="M0 70 C 22 70, 22 52, 44 52" fill="none" stroke="#004F9F" strokeWidth="2" strokeDasharray="3 4">
                  </path>
                </svg>
                {" "}
                <span style={{ display: "flex", flexDirection: "column", gap: "8px", background: "#F3F4F6", border: "1px solid #C8CCD2", borderRadius: "6px", padding: "14px", fontFamily: "Arial,Helvetica,sans-serif", fontSize: "11px", color: "#444" }}>
                  {" "}
                  <b style={{ fontSize: "11px" }}>
                    {"CvLAC · Artículos"}
                  </b>
                  {" "}
                  <span style={{ display: "block", height: "22px", background: "#FFFFFF", border: "1px solid #AEB4BD", borderRadius: "2px", padding: "3px 6px" }}>
                    {"Modelo de clasificación…"}
                  </span>
                  {" "}
                  <span style={{ display: "block", height: "22px", background: "#FFFFFF", border: "1.5px solid #004F9F", borderRadius: "2px", boxShadow: "0 0 0 3px #EAF2FB" }}>
                  </span>
                  {" "}
                  <span style={{ display: "block", height: "22px", background: "#FFFFFF", border: "1px solid #AEB4BD", borderRadius: "2px" }}>
                  </span>
                  {" "}
                  <span style={{ display: "block", height: "22px", background: "#FFFFFF", border: "1px solid #AEB4BD", borderRadius: "2px" }}>
                  </span>
                  {" "}
                </span>
                {" "}
              </a>
              {" "}
            </div>
            {" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "14px", marginTop: "70px" }}>
              {" "}
              <div className="card" style={{ padding: "24px" }}>
                <p style={{ margin: "0", fontFamily: "var(--font-geist-mono),monospace", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "10px", color: "#004F9F" }}>
                  {"Investigador"}
                </p>
                <h3 style={{ margin: "12px 0 0", fontWeight: "600", letterSpacing: "-0.05em", fontSize: "26px", color: "#0A1628" }}>
                  {"Su trayectoria, lista"}
                </h3>
                <p style={{ margin: "8px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#4A5568" }}>
                  {"Registra, revisa, prepara y reporta. Ve qué le falta a cada producto."}
                </p>
              </div>
              {" "}
              <div style={{ position: "relative", overflow: "clip", background: "radial-gradient(90% 90% at 85% 10%,#0B2A5C 0%,#081220 70%)", borderRadius: "24px", padding: "24px", color: "#FFFFFF" }}>
                <div aria-hidden="true" className="grain" style={{ opacity: "0.2" }}>
                </div>
                <p style={{ position: "relative", margin: "0", fontFamily: "var(--font-geist-mono),monospace", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "10px", color: "#9CC3FF" }}>
                  {"Líder de grupo · propuesta"}
                </p>
                <div style={{ position: "relative" }}>
                  <h3 style={{ margin: "12px 0 0", fontWeight: "600", letterSpacing: "-0.05em", fontSize: "26px" }}>
                    {"El GrupLAC al día"}
                  </h3>
                  <p style={{ margin: "8px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#AEBBD2" }}>
                    {"Ve qué tiene listo cada integrante, pide lo que falta y vincula lo reportado."}
                  </p>
                </div>
              </div>
              {" "}
              <div style={{ position: "relative", overflow: "clip", background: "linear-gradient(160deg,#F4F8FD 0%,#DCE9F8 100%)", border: "1px solid #E6EBF3", borderRadius: "24px", padding: "24px", boxShadow: "inset 0 1px 0 #FFFFFF" }}>
                <div aria-hidden="true" className="grain" style={{ opacity: "0.25" }}>
                </div>
                <p style={{ margin: "0", fontFamily: "var(--font-geist-mono),monospace", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "10px", color: "#004F9F" }}>
                  {"Decanatura · propuesta"}
                </p>
                <h3 style={{ margin: "12px 0 0", fontWeight: "600", letterSpacing: "-0.05em", fontSize: "26px", color: "#0A1628" }}>
                  {"La institución, en una órbita"}
                </h3>
                <p style={{ margin: "8px 0 0", fontSize: "14px", lineHeight: "1.6", color: "#4A5568" }}>
                  {"Los grupos y su producción en un observatorio, listo para cada medición."}
                </p>
              </div>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <section id="grupos" style={{ position: "relative", marginTop: "110px", background: "radial-gradient(70% 80% at 70% 45%,#0B2A5C 0%,#081220 70%)", color: "#FFFFFF", overflow: "clip" }}>
          {" "}
          <div aria-hidden="true" className="grain" style={{ opacity: "0.18" }}>
          </div>
          {" "}
          <div aria-hidden="true" style={{ position: "absolute", inset: "0", backgroundImage: "radial-gradient(rgba(156,195,255,0.18) 1px,transparent 1.3px)", backgroundSize: "28px 28px", WebkitMaskImage: "radial-gradient(60% 60% at 65% 50%,#000,transparent)", maskImage: "radial-gradient(60% 60% at 65% 50%,#000,transparent)" }}>
          </div>
          {" "}
          <div className="wrap gwrap" style={{ position: "relative", display: "grid", gridTemplateColumns: "minmax(0,0.8fr) minmax(0,1.2fr)", gap: "24px", alignItems: "center", paddingTop: "110px", paddingBottom: "90px" }}>
            {" "}
            <div>
              {" "}
              <span className="mono" style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "10px", color: "#9CC3FF" }}>
                <span className="pulse" style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#5B9BFF" }}>
                </span>
                {"GrupLAC público · medición 2024"}
              </span>
              {" "}
              <h2 className="h2" style={{ margin: "20px 0 0", fontSize: "54px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.05em" }}>
                {"Tu trayectoria también "}
                <span className="sf" style={{ fontStyle: "italic", fontWeight: "400", color: "#9CC3FF" }}>
                  {"suma a tu grupo."}
                </span>
              </h2>
              {" "}
              <p style={{ margin: "22px 0 0", fontSize: "16px", lineHeight: "1.6", color: "rgba(220,231,246,0.75)", maxWidth: "440px" }}>
                {"Unicamacho tiene diez grupos avalados. Lo que dejas listo en CvLAC es lo que tu grupo puede vincular en GrupLAC. Toca uno para verlo."}
              </p>
              {" "}
              <div style={{ marginTop: "28px", borderRadius: "20px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", padding: "20px", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
                {" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }} className="mono">
                  <span style={{ fontSize: "10px", color: "#9CB4D8" }}>
                    {"Grupo seleccionado"}
                  </span>
                  <span style={{ fontSize: "10px", color: "#9CC3FF" }}>
                    {sel.idx}{" / 10"}
                  </span>
                </div>
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "12px" }}>
                  <span style={css(sel.badge)}>
                    {sel.c}
                  </span>
                  <div>
                    <div style={{ fontSize: "26px", fontWeight: "600", letterSpacing: "-0.035em" }}>
                      {sel.n}
                    </div>
                    <div style={{ fontSize: "13px", color: "#9CB4D8", marginTop: "2px" }}>
                      {sel.cat}
                    </div>
                  </div>
                </div>
                {" "}
                <div style={{ display: "flex", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
                  <a href="https://scienti.minciencias.gov.co/gruplac/" style={{ display: "inline-flex", alignItems: "center", height: "36px", padding: "0 14px", borderRadius: "999px", background: "#FFFFFF", color: "#081220", fontSize: "13px", fontWeight: "500" }}>
                    {"Abrir GrupLAC"}
                  </a>
                </div>
                {" "}
              </div>
              {" "}
            </div>
            {" "}
            <div className="const" style={{ position: "relative", height: "600px" }}>
              {" "}
              <svg viewBox="0 0 700 640" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: "0", width: "100%", height: "100%" }}>
                <defs>
                  <radialGradient id="bcore" cx="50%" cy="50%" r="50%">
                    <stop offset="0" stopColor="#5B9BFF" stopOpacity="0.9">
                    </stop>
                    <stop offset="1" stopColor="#5B9BFF" stopOpacity="0">
                    </stop>
                  </radialGradient>
                </defs>
                <defs>
                  <linearGradient id="bsel" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9">
                    </stop>
                    <stop offset="1" stopColor="#5B9BFF">
                    </stop>
                  </linearGradient>
                </defs>
                <ellipse cx="350" cy="320" rx="300" ry="262" fill="rgba(91,155,255,0.025)" stroke="rgba(156,195,255,0.16)" strokeDasharray="2 7">
                </ellipse>
                <ellipse cx="350" cy="320" rx="228" ry="186" fill="rgba(91,155,255,0.035)" stroke="rgba(156,195,255,0.2)">
                </ellipse>
                <ellipse cx="350" cy="320" rx="150" ry="122" fill="rgba(91,155,255,0.05)" stroke="rgba(156,195,255,0.28)">
                </ellipse>
                <g className="orbit">
                  <ellipse cx="350" cy="320" rx="318" ry="278" fill="none" stroke="rgba(156,195,255,0.1)" strokeDasharray="1 14" strokeWidth="2">
                  </ellipse>
                </g>
                <g fontFamily="var(--font-geist-mono)" fontSize="9" letterSpacing="1.4" fill="rgba(156,195,255,0.6)">
                  <text x="504" y="316">
                    {"A"}
                  </text>
                  <text x="582" y="316">
                    {"B"}
                  </text>
                  <text x="654" y="316">
                    {"C"}
                  </text>
                </g>
                <path d={spokes} fill="none" stroke="rgba(156,195,255,0.2)" strokeWidth="1">
                </path>
                <path d={selSpoke} fill="none" stroke="url(#bsel)" strokeWidth="2.2" strokeLinecap="round">
                </path>
                <path className="flow" d={selSpoke} fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 14">
                </path>
                <circle cx="350" cy="320" r="84" fill="none" stroke="rgba(255,255,255,0.12)">
                </circle>
                <circle cx="350" cy="320" r="110" fill="url(#bcore)" opacity="0.5">
                </circle>
              </svg>
              {" "}
              <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: "128px", height: "128px", borderRadius: "50%", background: "#FFFFFF", color: "#081220", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", boxShadow: "0 0 0 10px rgba(255,255,255,0.06),0 0 80px rgba(91,155,255,0.6)" }}>
                <span style={{ fontSize: "11px", fontWeight: "600", lineHeight: "1.1" }}>
                  {"Unicamacho"}
                </span>
                <span className="sf" style={{ fontSize: "40px", lineHeight: "1", color: "#004F9F", fontStyle: "italic" }}>
                  {"10"}
                </span>
                <span className="mono" style={{ fontSize: "8px", color: "#6B7A90" }}>
                  {"grupos"}
                </span>
              </div>
              {" "}
              {nodes.map((g: any, i_g: number) => (
                <Fragment key={i_g}>
                  {" "}
                  <button type="button" className="node" onClick={g.pick} aria-pressed={g.on === "true"} style={css(g.st)}>
                    <span style={css(g.dot)}>
                      {g.c}
                    </span>
                    <span className="nn nf" style={{ fontSize: "13px", fontWeight: "500" }}>
                      {g.n}
                    </span>
                    <span className="nn ns" style={{ fontSize: "13px", fontWeight: "500" }}>
                      {g.s}
                    </span>
                  </button>
                  {" "}
                </Fragment>
              ))}
              {" "}
              <div style={{ position: "absolute", right: "0", bottom: "-6px", display: "flex", gap: "14px", fontSize: "12px", color: "#9CB4D8" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#FFFFFF" }}>
                  </span>
                  {"A"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#5B9BFF" }}>
                  </span>
                  {"B"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", border: "1.5px solid #9CC3FF" }}>
                  </span>
                  {"C"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", border: "1.5px dashed #9CB4D8" }}>
                  </span>
                  {"Por confirmar"}
                </span>
                <span style={{ color: "rgba(156,180,216,0.7)" }}>
                  {"· Más cerca del centro, mayor categoría"}
                </span>
              </div>
              {" "}
            </div>
            {" "}
          </div>
          {" "}
        </section>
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
                      <span className="mono" style={{ fontSize: "10px", color: "#8394B0" }}>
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
        <section id="empezar" className="wrap" style={{ paddingTop: "140px", paddingBottom: "120px" }}>
          {" "}
          <div className="cta">
            {" "}
            <div aria-hidden="true" className="cta-mesh">
            </div>
            {" "}
            <div aria-hidden="true" className="grain">
            </div>
            {" "}
            <div aria-hidden="true" style={{ position: "absolute", inset: "0", backgroundImage: "radial-gradient(rgba(0,79,159,0.16) 1px,transparent 1.3px)", backgroundSize: "26px 26px", WebkitMaskImage: "linear-gradient(180deg,#000,transparent 45%)", maskImage: "linear-gradient(180deg,#000,transparent 45%)" }}>
            </div>
            {" "}
            <div style={{ position: "relative" }}>
              {" "}
              <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "30px", padding: "0 12px", borderRadius: "999px", background: "rgba(255,255,255,0.75)", border: "1px solid #E6EBF3", fontSize: "13px", color: "#3B4658", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#004F9F" }}>
                </span>
                {"Correo institucional · registros privados"}
              </span>
              {" "}
              <h2 className="h2 ctah" style={{ margin: "22px auto 0", fontSize: "96px", lineHeight: "0.96", fontWeight: "600", letterSpacing: "-0.06em", color: "#0A1628" }}>
                {"Empecemos."}
              </h2>
              {" "}
              <p style={{ margin: "18px auto 0", fontSize: "18px", lineHeight: "1.55", color: "#3B4658", maxWidth: "460px" }}>
                {"Tu primera parada toma cinco minutos. Lo demás, Trayecta te lo va pidiendo a tu ritmo."}
              </p>
              {" "}
              <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap", marginTop: "30px" }}>
                <a href="/crear-cuenta" style={{ display: "inline-flex", alignItems: "center", height: "52px", padding: "0 26px", borderRadius: "999px", background: "#0A1628", color: "#FFFFFF", fontWeight: "500", boxShadow: "0 18px 36px -18px rgba(10,22,40,0.8)" }}>
                  {"Crear mi cuenta"}
                </a>
                <a href="/acceso" style={{ display: "inline-flex", alignItems: "center", height: "52px", padding: "0 22px", borderRadius: "999px", background: "rgba(255,255,255,0.8)", border: "1px solid #E6EBF3", color: "#0A1628", fontWeight: "500", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}>
                  {"Ver un panel de ejemplo"}
                </a>
              </div>
              {" "}
            </div>
            {" "}
            <svg className="ctaline" viewBox="0 0 1176 230" preserveAspectRatio="none" aria-hidden="true" style={{ position: "relative", display: "block", width: "calc(100% + 80px)", margin: "56px -40px 0", height: "230px" }}>
              <path className="draw" pathLength="1" d="M0 200 C 140 200, 180 150, 260 150 S 420 176, 520 140 S 700 70, 800 86 S 980 120, 1060 60 S 1150 30, 1176 26" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round">
              </path>
              <g fill="#FFFFFF">
                <circle cx="260" cy="150" r="5">
                </circle>
                <circle cx="520" cy="140" r="5">
                </circle>
                <circle cx="800" cy="86" r="5">
                </circle>
              </g>
              <circle cx="1060" cy="60" r="16" fill="#FFFFFF" opacity="0.18">
              </circle>
              <circle cx="1060" cy="60" r="7" fill="#004F9F" stroke="#FFFFFF" strokeWidth="2.4">
              </circle>
              <g fontFamily="var(--font-geist-mono)" fontSize="10" letterSpacing="1.2" fill="rgba(255,255,255,0.85)">
                <text x="260" y="176" textAnchor="middle">
                  {"REGISTRA"}
                </text>
                <text x="520" y="166" textAnchor="middle">
                  {"REVISA"}
                </text>
                <text x="800" y="112" textAnchor="middle">
                  {"PREPARA"}
                </text>
                <text x="1060" y="96" textAnchor="middle" fill="#FFFFFF">
                  {"REPORTA"}
                </text>
              </g>
            </svg>
            {" "}
          </div>
          {" "}
        </section>
        {" "}
        <footer style={{ background: "#004F9F", color: "#FFFFFF", overflow: "clip" }}>
          {" "}
          <div className="wrap ft" style={{ display: "grid", gridTemplateColumns: "1.4fr repeat(3,minmax(0,1fr))", gap: "32px", paddingTop: "64px", fontSize: "14px" }}>
            {" "}
            <div style={{ fontSize: "16px", color: "#DCE7F6", maxWidth: "260px", lineHeight: "1.5" }}>
              {"Asesor de trayectoria investigativa de Unicamacho."}
            </div>
            {" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <span className="mono" style={{ fontSize: "10px", color: "#BFD3EE" }}>
                {"Producto"}
              </span>
              <a href="#plataforma" style={{ color: "#FFFFFF" }}>
                {"Plataforma"}
              </a>
              <a href="#ruta" style={{ color: "#FFFFFF" }}>
                {"La ruta"}
              </a>
              <a href="#flujo" style={{ color: "#FFFFFF" }}>
                {"Cómo funciona"}
              </a>
              <a href="#preguntas" style={{ color: "#FFFFFF" }}>
                {"Preguntas"}
              </a>
            </div>
            {" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <span className="mono" style={{ fontSize: "10px", color: "#BFD3EE" }}>
                {"Unicamacho"}
              </span>
              <a href="https://www.uniajc.edu.co/investigacion/" style={{ color: "#FFFFFF" }}>
                {"Investigación"}
              </a>
              <a href="https://repositorio.uniajc.edu.co/" style={{ color: "#FFFFFF" }}>
                {"Repositorio"}
              </a>
            </div>
            {" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <span className="mono" style={{ fontSize: "10px", color: "#BFD3EE" }}>
                {"MinCiencias"}
              </span>
              <a href="https://scienti.minciencias.gov.co/cvlac/" style={{ color: "#FFFFFF" }}>
                {"CvLAC"}
              </a>
              <a href="https://scienti.minciencias.gov.co/gruplac/" style={{ color: "#FFFFFF" }}>
                {"GrupLAC"}
              </a>
            </div>
            {" "}
          </div>
          {" "}
          <div className="wrap">
            <div className="giant" aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: "24px", fontSize: "236px", lineHeight: "0.78", fontWeight: "600", letterSpacing: "-0.075em", marginTop: "56px", marginBottom: "28px", whiteSpace: "nowrap" }}>
              <svg width="0.7em" height="0.7em" viewBox="0 0 30 30" style={{ flexShrink: "0", marginBottom: "0.12em" }}>
                <rect width="30" height="30" rx="8" fill="#FFFFFF">
                </rect>
                <path d="M6 21 C 10 21, 11 11, 15.5 11 S 21 17, 24 11" fill="none" stroke="#004F9F" strokeWidth="2.2" strokeLinecap="round">
                </path>
                <circle cx="24" cy="11" r="2.6" fill="#004F9F">
                </circle>
              </svg>
              {"trayecta"}
            </div>
          </div>
          {" "}
          <div style={{ position: "relative", zIndex: "1", background: "#00427E" }}>
            <div className="wrap" style={{ display: "flex", justifyContent: "space-between", gap: "16px", flexWrap: "wrap", paddingTop: "18px", paddingBottom: "18px", fontSize: "12px", color: "#BFD3EE" }}>
              <span>
                {"© 2026 Institución Universitaria Antonio José Camacho"}
              </span>
              <span>
                {"Trayecta no está afiliada a MinCiencias"}
              </span>
            </div>
          </div>
          {" "}
        </footer>
        {" "}
      </div>
    </div>
  );
}
