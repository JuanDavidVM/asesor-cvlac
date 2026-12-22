"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { AvisoFlotante, Renglon, textoFaltantes, type Mensaje } from "@/components/tarjeta";
import { crearRegistro } from "@/features/registros/acciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { CAMPO_PADRE, camposVigentes, FAMILIAS, problemaDeFormato, TIPOS, tipoPorClave, type TipoRegistro } from "@/features/registros/catalogo";

import { CamposRegistro, erroresPorCampo, irAlCampo } from "../formulario";
import { FORMATOS_SOPORTE, subirSoporte } from "../subir";
import { loYaUsado } from "../ya-usado";
import { VistaPrevia } from "./vista-previa";

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function NuevoRegistro({ tipoInicial, registros }: { tipoInicial: string | null; registros: RegistroVista[] }) {
  const [tipo, setTipo] = useState<TipoRegistro | null>(() => TIPOS.find((t) => t.clave === tipoInicial) ?? null);
  if (tipo) return <PorPasos key={tipo.clave} tipo={tipo} registros={registros} volver={() => setTipo(null)} />;
  return <Elegir onElegir={setTipo} registros={registros} />;
}

/** Para quien no conoce los nombres de CvLAC: parte de lo que hizo. */
const HICE = [
  { valor: "publique", nombre: "Lo publiqué", tipos: ["articulo", "libro", "capitulo_libro", "manual_guia", "contenido_audiovisual"] },
  { valor: "presente", nombre: "Lo presenté", tipos: ["evento_presentacion", "evento_poster", "evento_cientifico", "obra_producto"] },
  { valor: "construi", nombre: "Lo construí", tipos: ["software", "prototipo", "innovacion_procesos", "carta_mapa", "desarrollo_web"] },
  { valor: "dirigi", nombre: "Dirigí o enseñé", tipos: ["trabajo_dirigido", "curso_corta_duracion", "asesoria_ondas", "proyecto"] },
  { valor: "comunidad", nombre: "Con una comunidad", tipos: ["pasc_interes_social", "pasc_cadenas_productivas", "pasc_politica_publica", "taller_creacion"] },
  { valor: "evalue", nombre: "Evalué o edité", tipos: ["jurado_trabajo_grado", "par_evaluador", "edicion", "consultoria"] },
];

function Elegir({ onElegir, registros }: { onElegir: (t: TipoRegistro) => void; registros: RegistroVista[] }) {
  const [hice, setHice] = useState(HICE[0]!.valor);
  const sinTerminar = registros.filter((x) => x.estado === "pendiente").slice(0, 4);
  const [familia, setFamilia] = useState<string>(FAMILIAS[0]!.clave);
  const [q, setQ] = useState("");
  const n = normal(q.trim());
  const tipos = useMemo(
    () => (n ? TIPOS.filter((t) => normal(`${t.nombre} ${t.descripcion}`).includes(n)) : TIPOS.filter((t) => t.familia === familia)),
    [n, familia],
  );
  return (
    <>
      <div className="encabezado">
        <h1>¿Qué vas a agregar?</h1>
        <Link href="/importar" className="btn btn-secundario">
          <Icono nombre="excel" tamano={18} />
          Importar Excel
        </Link>
      </div>
      <div className="herramientas">
        <label className="buscador">
          <Icono nombre="buscar" />
          <input type="search" placeholder="Escribe para encontrarlo: artículo, tesis, software" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar tipo de producto" />
        </label>
      </div>
      {!n ? (
        <div className="familias-elegir" role="group" aria-label="Familia">
          {FAMILIAS.map((f) => (
            <button key={f.clave} type="button" className="familia-elegir" aria-pressed={familia === f.clave} onClick={() => setFamilia(f.clave)}>
              <Icono nombre={f.clave} tamano={30} />
              {f.nombre}
            </button>
          ))}
        </div>
      ) : null}
      <div className="tipos" key={n ? "busca" : familia}>
        {tipos.map((t) => (
          <Renglon key={t.clave} icono={t.clave} titulo={t.nombre} linea={t.descripcion} onClick={() => onElegir(t)} />
        ))}
      </div>
      {!tipos.length ? <p className="vacio">Ningún tipo coincide con «{q}».</p> : null}
      {!n ? (
        <div className="agregar-abajo">
          <section aria-labelledby="no-se">
            <h2 id="no-se">¿No sabes cuál es?</h2>
            <p className="sutil">Dinos qué hiciste.</p>
            <div className="hice" role="group" aria-label="Qué hiciste">
              {HICE.map((h) => (
                <button key={h.valor} type="button" aria-pressed={h.valor === hice} onClick={() => setHice(h.valor)}>
                  {h.nombre}
                </button>
              ))}
            </div>
            <div className="sugeridos" key={hice}>
              {HICE.find((h) => h.valor === hice)!.tipos.map((k) => {
                const t = tipoPorClave(k)!;
                return (
                  <button key={k} type="button" onClick={() => onElegir(t)}>
                    <Icono nombre={k} tamano={18} />
                    {t.nombre}
                  </button>
                );
              })}
            </div>
          </section>
          {sinTerminar.length ? (
            <section aria-labelledby="sin-terminar">
              <h2 id="sin-terminar">Sin terminar</h2>
              <p className="sutil">Retómalos donde quedaron.</p>
              <div className="renglones">
                {sinTerminar.map((x) => (
                  <Renglon key={x.id} icono={x.tipo} titulo={x.titulo} linea={textoFaltantes(x.faltantes)} tono="falta" href={`/registros?abrir=${x.id}&campo=${x.faltantes[0]?.clave ?? ""}`} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

const POR_PASO = 3;
/** Datos que una persona suele escribir igual en varios registros. */

function PorPasos({ tipo, registros, volver }: { tipo: TipoRegistro; registros: RegistroVista[]; volver: () => void }) {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [valores, setValores] = useState<Record<string, string>>({});
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [archivo, setArchivo] = useState<File | null>(null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [pendiente, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);

  // El título va solo, y el resto en grupos cortos. El soporte cierra.
  const grupos = useMemo(() => {
    const resto = camposVigentes(tipo, valores)
      .filter((c) => !c.extra && c.clave !== tipo.campoTitulo)
      // Primero lo que hace falta para guardar.
      .sort((a, b) => Number(b.minimo) - Number(a.minimo))
      .map((c) => c.clave);
    const lista = [[tipo.campoTitulo]];
    for (let i = 0; i < resto.length; i += POR_PASO) lista.push(resto.slice(i, i + POR_PASO));
    return lista;
    // Un dato puede abrir otros: el registro de un software, por ejemplo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, camposVigentes(tipo, valores).length]);
  const sugerencias = useMemo(() => loYaUsado(tipo, registros), [tipo, registros]);
  const total = grupos.length + (tipo.requiereSoporte ? 1 : 0);
  const actual = grupos[paso];
  const ultimo = paso === total - 1;

  function mover(a: number) {
    if (a > paso && actual) {
      const nuevos: Record<string, string[]> = {};
      for (const k of actual) {
        const c = tipo.campos.find((x) => x.clave === k)!;
        const v = (valores[k] ?? "").trim();
        const p = problemaDeFormato(c, v);
        if (p) nuevos[k] = [p];
        else if (!v && c.minimo) nuevos[k] = ["Hace falta para guardar."];
      }
      setErrores(nuevos);
      const primero = Object.keys(nuevos)[0];
      if (primero) return irAlCampo(tipo.clave, primero);
    }
    setPaso(a);
  }

  function guardar() {
    const campos = Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, v.trim()]));
    iniciar(async () => {
      const r = await crearRegistro({ tipo: tipo.clave, campos });
      if (!r.ok) {
        const por = erroresPorCampo(r.errores);
        setErrores(por);
        const primero = Object.keys(por)[0];
        const donde = grupos.findIndex((g) => primero && g.includes(primero));
        if (donde >= 0) {
          setPaso(donde);
          window.setTimeout(() => irAlCampo(tipo.clave, primero!), 50);
        } else setMensaje({ tipo: "error", texto: r.mensaje });
        return;
      }
      const id = r.datos.registro.id;
      if (archivo) {
        const s = await subirSoporte(archivo, r.datos.registro);
        if (!s.ok) {
          // El registro ya existe: se abre para reintentar solo el soporte.
          setMensaje({ tipo: "error", texto: `El registro se guardó, pero el soporte no: ${s.mensaje}` });
          window.setTimeout(() => router.push(`/registros?abrir=${id}&campo=_soporte`), 2600);
          return;
        }
      }
      router.push(`/registros?aviso=creado&abrir=${id}`);
      router.refresh();
    });
  }

  return (
    <div className="agregando">
      <div className="agregando-forma">
      <div className="encabezado" style={{ flexWrap: "nowrap" }}>
        <div className="fila" style={{ flexWrap: "nowrap", minWidth: 0 }}>
          <span className="ficha-icono">
            <Icono nombre={tipo.clave} />
          </span>
          <h1>{tipo.nombre}</h1>
        </div>
        <button type="button" className="btn btn-fantasma" onClick={volver}>
          Cambiar
        </button>
      </div>
      <div className="pasos" role="img" aria-label={`Paso ${paso + 1} de ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} data-hecho={i <= paso || undefined} />
        ))}
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (ultimo) guardar();
          else mover(paso + 1);
        }}
      >
        <div className="paso" key={paso}>
          {actual ? (
            <CamposRegistro
              tipo={tipo.clave}
              valores={valores}
              onCambio={(k, v) => setValores((s) => ({ ...s, [k]: v }))}
              errores={errores}
              solo={actual}
              extras={ultimo}
              enfocar={actual[0]!}
              sugerencias={sugerencias}
            />
          ) : (
            <>
              <button
                type="button"
                className="soltar-aqui"
                style={{ minHeight: 200, flexDirection: "column" }}
                onClick={() => entrada.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setArchivo(e.dataTransfer.files[0] ?? null);
                }}
              >
                <Icono nombre={archivo ? "archivo" : "subir"} tamano={34} />
                {archivo ? archivo.name : "Suelta el soporte, o elígelo"}
              </button>
              {tipo.soportes.length ? <p className="ayuda">CvLAC pide: {tipo.soportes.join("; ")}.</p> : null}
              <input ref={entrada} type="file" hidden accept={FORMATOS_SOPORTE} onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
            </>
          )}
        </div>
        <div className="paso-pie">
          {paso ? (
            <button type="button" className="btn btn-fantasma" onClick={() => mover(paso - 1)}>
              Atrás
            </button>
          ) : null}
          {!ultimo && paso > 0 && tipo.campos.every((c) => !c.minimo || valores[c.clave]?.trim()) ? (
            <button type="button" className="btn btn-fantasma" onClick={guardar} disabled={pendiente}>
              Guardar y seguir luego
            </button>
          ) : null}
          <button type="submit" className="btn btn-primario" disabled={pendiente}>
            {pendiente ? "Guardando…" : ultimo ? "Guardar registro" : "Continuar"}
          </button>
        </div>
      </form>
      </div>
      <VistaPrevia
        tipo={tipo}
        valores={valores}
        archivo={archivo}
        activos={actual ?? ["_soporte"]}
        irA={(k) => {
          const donde = k === "_soporte" ? total - 1 : grupos.findIndex((g) => g.includes(k));
          if (donde < 0) return;
          mover(donde);
          if (k !== "_soporte") window.setTimeout(() => irAlCampo(tipo.clave, k), 60);
        }}
      />
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </div>
  );
}
