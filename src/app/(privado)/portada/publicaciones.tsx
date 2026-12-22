"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import { useSincronizado } from "@/components/sincronia";
import { AvisoFlotante, Selector, type Mensaje } from "@/components/tarjeta";
import { Campo } from "@/components/ui";
import { retirarDestacado } from "@/features/destacados/acciones";
import type { DestacadoVista } from "@/features/destacados/casos-de-uso";

import { reducirFoto } from "./reducir";

const mesYAnio = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString("es-CO", { month: "long", year: "numeric" });

export function Publicaciones({ iniciales }: { iniciales: DestacadoVista[] }) {
  const router = useRouter();
  const [lista, setLista] = useSincronizado(iniciales);
  const [nueva, setNueva] = useState<{ archivo: File | null } | null>(null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [abierta, setAbierta] = useState<DestacadoVista | null>(null);
  /** Cambia con cada edición, para que el navegador no muestre la imagen anterior. */
  const [version, setVersion] = useState(0);
  const srcDe = (d: DestacadoVista) => (d.tieneImagen ? `/api/destacados/${d.id}${version ? `?v=${version}` : ""}` : null);
  const [porRetirar, setPorRetirar] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  function retirar(d: DestacadoVista) {
    setPorRetirar(null);
    iniciar(async () => {
      const r = await retirarDestacado({ id: d.id });
      if (!r.ok) return setMensaje({ tipo: "error", texto: r.mensaje });
      setLista((l) => l.filter((x) => x.id !== d.id));
      setMensaje({ tipo: "ok", texto: "Retirada de la portada." });
    });
  }

  return (
    <>
      <div className="encabezado">
        <h1>Publicaciones</h1>
        <button type="button" className="btn btn-primario" onClick={() => setNueva({ archivo: null })}>
          <Icono nombre="mas" tamano={18} />
          Publicar
        </button>
      </div>
      <ul
        className="publicaciones"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) setNueva({ archivo: f });
        }}
      >
        {lista.map((d) => (
          <li key={d.id}>
            <button type="button" className="pub-abrir" onClick={() => setAbierta(d)} aria-label={`Abrir ${d.titulo}`}>
              <Cara d={d} src={srcDe(d)} />
              <span className="pub-ver" aria-hidden="true">
                <Icono nombre="editar" tamano={17} />
                Ver y editar
              </span>
            </button>
            <div className="fila entre" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <p>
                <b className="recorte">{d.titulo}</b>
                <span className="sutil">{mesYAnio(d.fecha)}</span>
              </p>
              <button type="button" className="boton-icono" onClick={() => setPorRetirar(d.id)} disabled={pendiente} aria-label={`Retirar ${d.titulo}`}>
                <Icono nombre="borrar" />
              </button>
            </div>
            {porRetirar === d.id ? (
              <div className="retirar" role="alertdialog" aria-label={`Retirar ${d.titulo}`}>
                <p>Se borra de la portada y no se puede recuperar.</p>
                <button type="button" className="btn btn-fantasma btn-sm" autoFocus onClick={() => setPorRetirar(null)}>
                  Conservar
                </button>
                <button type="button" className="btn btn-peligro btn-sm" onClick={() => retirar(d)}>
                  Retirar
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {!lista.length ? (
        <div className="vacio">
          <span className="ficha-icono">
            <Icono nombre="imagen" tamano={32} />
          </span>
          <h2>La portada aún no muestra eventos ni artículos</h2>
          <button type="button" className="btn btn-primario" onClick={() => setNueva({ archivo: null })}>
            Publicar el primero
          </button>
        </div>
      ) : null}
      {abierta ? (
        <Publicar
          key={abierta.id}
          editando={abierta}
          imagenActual={srcDe(abierta)}
          archivoInicial={null}
          cerrar={() => setAbierta(null)}
          alPublicar={(d) => {
            setLista((l) => l.map((x) => (x.id === d.id ? d : x)));
            setVersion((v) => v + 1);
            router.refresh();
            setAbierta(null);
            setMensaje({ tipo: "ok", texto: "Cambios publicados." });
          }}
        />
      ) : null}
      {nueva ? (
        <Publicar
          archivoInicial={nueva.archivo}
          cerrar={() => setNueva(null)}
          alPublicar={(d) => {
            setLista((l) => [d, ...l]);
            router.refresh();
            setNueva(null);
            setMensaje({ tipo: "ok", texto: "Publicado en la portada." });
          }}
        />
      ) : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </>
  );
}

function Cara({ d, src }: { d: Pick<DestacadoVista, "clase" | "titulo" | "lugar">; src: string | null }) {
  return (
    <span className="pub-cara">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" />
      ) : (
        <>
          <Icono nombre={d.clase === "articulo" ? "art" : "imagen"} tamano={28} />
          <b>{d.titulo && d.clase === "articulo" ? d.titulo : d.clase === "articulo" ? "Imagen opcional" : "Aquí va la foto"}</b>
          {d.lugar ? <small>{d.lugar}</small> : null}
        </>
      )}
    </span>
  );
}

const VACIA = { titulo: "", lugar: "", fecha: "", descripcion: "", autores: "", enlace: "" };

function Publicar({
  archivoInicial,
  editando = null,
  imagenActual = null,
  cerrar,
  alPublicar,
}: {
  archivoInicial: File | null;
  /** La publicación que se corrige; sin ella, se crea una. */
  editando?: DestacadoVista | null;
  imagenActual?: string | null;
  cerrar: () => void;
  alPublicar: (d: DestacadoVista) => void;
}) {
  const inicial = editando ? { titulo: editando.titulo, lugar: editando.lugar ?? "", fecha: editando.fecha, descripcion: editando.descripcion ?? "", autores: editando.autores ?? "", enlace: editando.enlace ?? "" } : VACIA;
  const [clase, setClase] = useState<DestacadoVista["clase"]>(editando?.clase ?? "foto");
  const [v, setV] = useState(inicial);
  const [foto, setFoto] = useState<{ archivo: File; url: string } | null>(null);
  // Corregir un texto no vuelve a pedirlo; cambiar la foto, sí.
  const [permiso, setPermiso] = useState(Boolean(editando));
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [encima, setEncima] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);
  const cambio = (k: keyof typeof VACIA) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function elegir(f: File | null | undefined) {
    if (!f) return;
    try {
      const archivo = await reducirFoto(f);
      setFoto({ archivo, url: URL.createObjectURL(archivo) });
      if (editando) setPermiso(false);
      setErrores((e) => ({ ...e, archivo: [] }));
    } catch {
      setErrores((e) => ({ ...e, archivo: ["No se pudo leer la imagen. Prueba con una JPG o PNG."] }));
    }
  }
  useEffect(() => {
    void elegir(archivoInicial);
  }, [archivoInicial]);
  useEffect(() => () => void (foto && URL.revokeObjectURL(foto.url)), [foto]);

  function publicar(e: React.FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const f = new FormData();
      f.set("clase", clase);
      for (const [k, x] of Object.entries(v)) if (x.trim()) f.set(k, x.trim());
      if (permiso) f.set("permiso", "si");
      if (foto) f.set("archivo", foto.archivo);
      try {
        const r = (await (await fetch(editando ? `/api/destacados/${editando.id}` : "/api/destacados", { method: editando ? "PUT" : "POST", body: f })).json()) as
          | { ok: true; datos: { destacado: DestacadoVista } }
          | { ok: false; mensaje: string; errores: Record<string, string[]> };
        if (r.ok) return alPublicar(r.datos.destacado);
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) setMensaje({ tipo: "error", texto: r.mensaje });
      } catch {
        setMensaje({ tipo: "error", texto: "No se pudo publicar. Revisa tu conexión." });
      }
    });
  }

  const articulo = clase === "articulo";
  const sucio = Boolean(foto) || JSON.stringify(v) !== JSON.stringify(inicial);
  return (
    <Lamina titulo={editando ? "Publicación" : "Publicar en la portada"} ancha cerrar={cerrar} sinGuardar={sucio && (editando ? "Tienes cambios sin publicar." : "Aún no lo has publicado.")}>
      <form onSubmit={publicar} noValidate className="detalle-forma">
        <div className="detalle publicar">
        <div className="publicar-muestra">
          <h3>Así se verá en la portada</h3>
          <button
            type="button"
            data-encima={encima}
            onClick={() => entrada.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setEncima(true);
            }}
            onDragLeave={() => setEncima(false)}
            onDrop={(e) => {
              e.preventDefault();
              setEncima(false);
              void elegir(e.dataTransfer.files[0]);
            }}
            aria-label={foto ? "Cambiar la imagen" : "Elegir o tomar una foto"}
          >
            <Cara d={{ clase, titulo: v.titulo, lugar: v.lugar }} src={foto?.url ?? imagenActual} />
          </button>
          <div className="publicar-texto" aria-live="polite">
            <b data-vacio={!v.titulo || undefined}>{v.titulo || (articulo ? "Título del artículo" : "Título del evento")}</b>
            <span data-vacio={!(v.lugar || v.fecha) || undefined}>{[v.lugar, v.fecha && mesYAnio(v.fecha)].filter(Boolean).join(", ") || (articulo ? "Revista y fecha" : "Lugar y fecha")}</span>
            {articulo && v.autores ? <span>{v.autores}</span> : null}
            <p data-vacio={!v.descripcion || undefined}>{v.descripcion || (articulo ? "El resumen aparece al abrirla." : "La historia aparece al abrirla.")}</p>
          </div>
          {errores.archivo?.length ? <span className="error-campo">{errores.archivo.join(" ")}</span> : null}
          <input ref={entrada} type="file" accept="image/*" hidden onChange={(e) => void elegir(e.target.files?.[0])} />
        </div>
        <div className="pila tarjeta-detalle">
          <button type="button" className="publicar-foto" onClick={() => entrada.current?.click()}>
            <Icono nombre="imagen" tamano={24} />
            <span>
              <b>{foto || imagenActual ? "Cambiar la foto" : articulo ? "Agregar una imagen (opcional)" : "Agregar la foto del evento"}</b>
              <small>{foto ? foto.archivo.name : "JPG o PNG. También puedes arrastrarla a la tarjeta o tomarla con el celular."}</small>
            </span>
          </button>
          {editando ? null : <Selector<DestacadoVista["clase"]>
            etiqueta="Qué publicas"
            valor={clase}
            onCambio={setClase}
            opciones={[
              { valor: "foto", nombre: "Foto de evento" },
              { valor: "articulo", nombre: "Artículo" },
            ]}
          />}
          <Campo etiqueta="Título" name="titulo" value={v.titulo} onChange={cambio("titulo")} maxLength={160} errores={errores.titulo} />
          <div className="publicar-dos">
          <Campo etiqueta={articulo ? "Revista" : "Lugar"} name="lugar" value={v.lugar} onChange={cambio("lugar")} maxLength={120} errores={errores.lugar} />
          <Campo etiqueta="Fecha" name="fecha" type="date" value={v.fecha} onChange={cambio("fecha")} errores={errores.fecha} />
          </div>
          {articulo ? (
            <>
              <Campo etiqueta="Autores" name="autores" value={v.autores} onChange={cambio("autores")} maxLength={300} errores={errores.autores} />
              <Campo etiqueta="Enlace al artículo" name="enlace" type="url" placeholder="https://" value={v.enlace} onChange={cambio("enlace")} maxLength={500} errores={errores.enlace} />
            </>
          ) : null}
          <div className="campo">
            <label htmlFor="pub-descripcion">{articulo ? "Resumen" : "La historia, en dos frases"}</label>
            <textarea id="pub-descripcion" className="entrada" rows={4} maxLength={500} value={v.descripcion} onChange={cambio("descripcion")} />
            {errores.descripcion ? <span className="error-campo">{errores.descripcion.join(" ")}</span> : null}
          </div>
          <label className="permiso">
            <input type="checkbox" checked={permiso} onChange={(e) => setPermiso(e.target.checked)} />
            <span>Quienes aparecen y quienes son autores autorizaron publicarlo. Lo verá cualquiera que entre a la portada.</span>
          </label>
          {errores.permiso ? <span className="error-campo">{errores.permiso.join(" ")}</span> : null}
        </div>
        </div>
        <div className="lamina-pie">
          <span className="sutil">{editando ? "Los cambios se ven de inmediato en la página de entrada." : sucio ? "Nada se publica hasta que toques Publicar." : "Aparece de inmediato en la página de entrada."}</span>
          <button type="submit" className="btn btn-primario" disabled={pendiente || (Boolean(editando) && !sucio)}>
            {pendiente ? "Publicando…" : editando ? "Guardar cambios" : "Publicar"}
          </button>
        </div>
      </form>
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </Lamina>
  );
}
