"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { COLOR_FAMILIA } from "@/components/ui";
import { crearRegistro } from "@/features/registros/acciones";
import { FAMILIAS, TIPOS, tipoPorClave } from "@/features/registros/catalogo";

import { FormularioRegistro } from "../formulario";

export function NuevoRegistro({ tipoInicial }: { tipoInicial: string | null }) {
  const router = useRouter();
  const [tipo, setTipo] = useState<string | null>(tipoInicial && tipoPorClave(tipoInicial) ? tipoInicial : null);

  if (tipo) {
    const tp = tipoPorClave(tipo)!;
    return (
      <div className="pila">
        <div className="fila entre">
          <div>
            <span className="sutil">{FAMILIAS.find((f) => f.clave === tp.familia)?.nombre}</span>
            <h2 style={{ fontSize: 20 }}>{tp.nombre}</h2>
          </div>
          <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setTipo(null)}>
            Cambiar tipo
          </button>
        </div>
        <FormularioRegistro
          key={tipo}
          tipo={tipo}
          onCancelar={() => router.push("/registros")}
          onGuardar={async (campos) => {
            const r = await crearRegistro({ tipo, campos });
            if (r.ok) {
              router.push(`/registros?aviso=creado&abrir=${r.datos.registro.id}`);
              router.refresh();
              return { ok: true };
            }
            return { ok: false, mensaje: r.mensaje, errores: r.errores };
          }}
        />
      </div>
    );
  }

  return (
    <div className="pila" style={{ gap: 26 }}>
      {FAMILIAS.map((f) => (
        <section key={f.clave} aria-labelledby={`fam-${f.clave}`}>
          <div className="fila" style={{ gap: 8, marginBottom: 4 }}>
            <i className="punto-familia" style={{ background: COLOR_FAMILIA[f.clave] }} />
            <h2 id={`fam-${f.clave}`} style={{ fontSize: 16 }}>
              {f.nombre}
            </h2>
          </div>
          <p className="sutil" style={{ marginBottom: 10, maxWidth: 720 }}>
            {f.descripcion}
          </p>
          <div className="tipos">
            {TIPOS.filter((t) => t.familia === f.clave).map((t) => (
              <button key={t.clave} type="button" className="tipo-boton" onClick={() => setTipo(t.clave)}>
                <b style={{ fontWeight: 600 }}>{t.nombre}</b>
                <small>{t.descripcion}</small>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
