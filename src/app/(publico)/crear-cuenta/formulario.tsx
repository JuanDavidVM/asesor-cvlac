"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { LONGITUD_MINIMA_CONTRASENA } from "@/features/auth/validaciones";
import { registrar } from "@/features/auth/acciones";

import { CasillaAutorizacion } from "@/components/cuenta/casilla-autorizacion";

import { CampoAcceso, CampoContrasena, Privacidad, Sello } from "../piezas";

export function FormularioRegistro() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<{ mensaje: string; errores: Record<string, string[]> } | null>(null);

  function enviar(f: FormData) {
    setError(null);
    iniciar(async () => {
      const r = await registrar({
        nombre: f.get("nombre"),
        correo: f.get("correo"),
        contrasena: f.get("contrasena"),
        autoriza: f.get("autoriza"),
      });
      if (r.ok) {
        router.push(`/verificar-correo?correo=${encodeURIComponent(r.datos.correo)}&nuevo=1`);
        return;
      }
      setError({ mensaje: r.mensaje, errores: r.errores });
    });
  }

  return (
    <>
      <Sello />
      <h1>Crear cuenta</h1>
      <p className="bajada">Tu trayectoria en un solo lugar, lista para CvLAC.</p>
      <form action={enviar} className="acceso-campos" noValidate>
        <CampoAcceso etiqueta="Nombre completo" name="nombre" icono="persona" autoComplete="name" required errores={error?.errores.nombre} />
        <CampoAcceso
          etiqueta="Correo"
          name="correo"
          icono="correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@uniajc.edu.co"
          required
          errores={error?.errores.correo}
        />
        <CampoContrasena autoComplete="new-password" errores={error?.errores.contrasena} ayuda={`Mínimo ${LONGITUD_MINIMA_CONTRASENA} caracteres.`} />
        <CasillaAutorizacion errores={error?.errores.autoriza} />
        {error && !Object.keys(error.errores).length ? <Aviso tipo="error">{error.mensaje}</Aviso> : null}
        <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
          {pendiente ? "Creando tu cuenta…" : "Crear mi cuenta"}
        </button>
      </form>
      <p className="separador">¿Ya tienes cuenta?</p>
      <Link href="/acceso" className="btn btn-secundario btn-bloque">
        Ingresar
      </Link>
      <Privacidad />
    </>
  );
}
