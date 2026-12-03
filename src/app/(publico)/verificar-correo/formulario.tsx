"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { reenviarCodigoVerificacion, verificarCorreo } from "@/features/auth/acciones";

import { CampoAcceso, Privacidad, Sello } from "../piezas";

export function FormularioVerificacion({ correoInicial, nuevo }: { correoInicial: string; nuevo: boolean }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [correo, setCorreo] = useState(correoInicial);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    nuevo ? { tipo: "ok", texto: "Te enviamos un código de 6 dígitos. Revisa también la carpeta de spam." } : null,
  );
  const [errores, setErrores] = useState<Record<string, string[]>>({});

  function enviar(f: FormData) {
    setAviso(null);
    iniciar(async () => {
      const r = await verificarCorreo({ correo: f.get("correo"), codigo: f.get("codigo") });
      if (r.ok) {
        router.replace("/inicio");
        router.refresh();
        return;
      }
      setErrores(r.errores);
      if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
    });
  }

  function reenviar() {
    setAviso(null);
    iniciar(async () => {
      const r = await reenviarCodigoVerificacion({ correo });
      if (r.ok) setAviso({ tipo: "ok", texto: "Te enviamos un código nuevo." });
      else {
        setErrores(r.errores);
        if (!Object.keys(r.errores).length) setAviso({ tipo: "error", texto: r.mensaje });
      }
    });
  }

  return (
    <>
      <Sello />
      <h1>Verifica tu correo</h1>
      <p className="bajada">Escribe el código que llegó a tu correo institucional.</p>
      {aviso ? (
        <div style={{ marginTop: 20 }}>
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      ) : null}
      <form action={enviar} className="acceso-campos" noValidate>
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
        <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
          {pendiente ? "Verificando…" : "Verificar"}
        </button>
      </form>
      <button type="button" className="btn btn-fantasma btn-bloque" style={{ marginTop: 10 }} onClick={reenviar} disabled={pendiente || !correo}>
        Enviarme otro código
      </button>
      <p className="separador">¿Correo equivocado?</p>
      <Link href="/crear-cuenta" className="btn btn-secundario btn-bloque">
        Volver a crear la cuenta
      </Link>
      <Privacidad />
    </>
  );
}
