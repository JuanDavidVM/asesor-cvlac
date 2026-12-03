"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { LONGITUD_MINIMA_CONTRASENA } from "@/features/auth/validaciones";
import { restablecerContrasena, solicitarRestablecimiento } from "@/features/auth/acciones";

import { CampoAcceso, CampoContrasena, Privacidad, Sello } from "../piezas";

export function FormularioRecuperar({ correoInicial }: { correoInicial: string }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [paso, setPaso] = useState<"pedir" | "cambiar">("pedir");
  const [correo, setCorreo] = useState(correoInicial);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  function pedir(f: FormData) {
    setAviso(null);
    iniciar(async () => {
      const r = await solicitarRestablecimiento({ correo: f.get("correo") });
      if (r.ok) {
        setErrores({});
        setPaso("cambiar");
        setAviso({ tipo: "ok", texto: "Si el correo tiene cuenta, te llegó un código de 6 dígitos." });
      } else {
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
      }
    });
  }

  function cambiar(f: FormData) {
    setAviso(null);
    iniciar(async () => {
      const r = await restablecerContrasena({ correo, codigo: f.get("codigo"), contrasena: f.get("contrasena") });
      if (r.ok) {
        router.replace(`/acceso?aviso=restablecida&correo=${encodeURIComponent(correo)}`);
        return;
      }
      setErrores(r.errores);
      if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  return (
    <>
      <Sello />
      <h1>Recuperar contraseña</h1>
      <p className="bajada">{paso === "pedir" ? "Te enviamos un código para elegir una contraseña nueva." : `Escribe el código que enviamos a ${correo}.`}</p>
      {aviso ? (
        <div style={{ marginTop: 20 }}>
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      ) : null}
      {paso === "pedir" ? (
        <form action={pedir} className="acceso-campos" noValidate>
          <CampoAcceso
            etiqueta="Correo institucional"
            name="correo"
            icono="correo"
            type="email"
            autoComplete="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            errores={errores.correo}
          />
          <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
            {pendiente ? "Enviando…" : "Enviar código"}
          </button>
        </form>
      ) : (
        <form action={cambiar} className="acceso-campos" noValidate>
          <CampoAcceso
            etiqueta="Código"
            name="codigo"
            icono="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            required
            autoFocus
            errores={errores.codigo}
          />
          <CampoContrasena etiqueta="Contraseña nueva" autoComplete="new-password" errores={errores.contrasena} ayuda={`Mínimo ${LONGITUD_MINIMA_CONTRASENA} caracteres.`} />
          <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Cambiar contraseña"}
          </button>
          <button type="button" className="btn btn-fantasma btn-bloque" onClick={() => setPaso("pedir")}>
            Usar otro correo
          </button>
        </form>
      )}
      <p className="separador">¿La recordaste?</p>
      <Link href="/acceso" className="btn btn-secundario btn-bloque">
        Ingresar
      </Link>
      <Privacidad />
    </>
  );
}
