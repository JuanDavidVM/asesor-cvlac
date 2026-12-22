"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { LONGITUD_MINIMA_CONTRASENA } from "@/features/auth/validaciones";
import {
  comprobarCodigoRestablecimiento,
  restablecerContrasena,
  solicitarRestablecimiento,
} from "@/features/auth/acciones";

import { CampoAcceso, CampoContrasena, Privacidad, Sello } from "../piezas";

/**
 * Recuperar la contraseña en tres pasos, cada uno con un solo dato:
 * pedir el código, comprobarlo y elegir la contraseña nueva. Así un error de la
 * contraseña nunca parece un error del código.
 *
 * Cada paso lleva su propia `key`: sin ella React reutilizaba el campo del
 * correo como campo del código, que llegaba al servidor con el correo dentro.
 */
export function FormularioRecuperar({ correoInicial }: { correoInicial: string }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [paso, setPaso] = useState<"pedir" | "codigo" | "cambiar">("pedir");
  const [correo, setCorreo] = useState(correoInicial);
  const [codigo, setCodigo] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  function pedir(f: FormData) {
    setAviso(null);
    iniciar(async () => {
      const r = await solicitarRestablecimiento({ correo: f.get("correo") });
      if (r.ok) {
        setErrores({});
        setPaso("codigo");
        setAviso({ tipo: "ok", texto: "Si el correo tiene cuenta, te llegó un código." });
      } else {
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
      }
    });
  }

  function comprobar(f: FormData) {
    setAviso(null);
    const escrito = String(f.get("codigo") ?? "");
    iniciar(async () => {
      const r = await comprobarCodigoRestablecimiento({ correo, codigo: escrito });
      if (r.ok) {
        setErrores({});
        setCodigo(escrito);
        setPaso("cambiar");
        return;
      }
      setErrores(r.errores);
      if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  function cambiar(f: FormData) {
    setAviso(null);
    iniciar(async () => {
      const r = await restablecerContrasena({ correo, codigo, contrasena: f.get("contrasena") });
      if (r.ok) {
        router.replace(`/acceso?aviso=restablecida&correo=${encodeURIComponent(correo)}`);
        return;
      }
      // El código pudo vencer mientras se escribía la contraseña: vuelve a pedirlo.
      if (r.errores.codigo) {
        setPaso("codigo");
        setCodigo("");
      }
      setErrores(r.errores);
      if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  const bajada = {
    pedir: "Te enviamos un código para elegir una contraseña nueva.",
    codigo: `Escribe el código que enviamos a ${correo}.`,
    cambiar: "El código es correcto. Elige tu contraseña nueva.",
  }[paso];

  return (
    <>
      <Sello />
      <h1>Recuperar contraseña</h1>
      <p className="bajada">{bajada}</p>
      {aviso ? (
        <div className="acceso-aviso">
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      ) : null}
      {paso === "pedir" ? (
        <form key="pedir" action={pedir} className="acceso-campos" noValidate>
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
      ) : paso === "codigo" ? (
        <form key="codigo" action={comprobar} className="acceso-campos" noValidate>
          <CampoAcceso
            etiqueta="Código"
            name="codigo"
            icono="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={14}
            placeholder="000000"
            required
            autoFocus
            errores={errores.codigo}
          />
          <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
            {pendiente ? "Comprobando…" : "Continuar"}
          </button>
          <button type="button" className="btn btn-fantasma btn-bloque" onClick={() => setPaso("pedir")}>
            Pedir otro código o usar otro correo
          </button>
        </form>
      ) : (
        <form key="cambiar" action={cambiar} className="acceso-campos" noValidate>
          <CampoContrasena
            etiqueta="Contraseña nueva"
            autoComplete="new-password"
            autoFocus
            errores={errores.contrasena}
            ayuda={`Mínimo ${LONGITUD_MINIMA_CONTRASENA} caracteres.`}
          />
          <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Cambiar contraseña"}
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
