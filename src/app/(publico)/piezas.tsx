"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";

import { Marca } from "@/components/ui";

/** Sello de la pantalla de acceso: la misma marca de la app. */
export function Sello() {
  return <Marca tamano={44} />;
}

const ICONOS = {
  correo: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
  candado: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  persona: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  ),
  codigo: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
    </svg>
  ),
};

type PropsCampo = InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  name: string;
  icono: keyof typeof ICONOS;
  errores?: string[] | undefined;
  ayuda?: ReactNode;
  accesorio?: ReactNode;
};

/** Campo con icono a la izquierda, ayuda y error accesibles. */
export function CampoAcceso({ etiqueta, name, icono, errores, ayuda, accesorio, className, ...resto }: PropsCampo) {
  const id = `acc-${name}`;
  const describe = [ayuda ? `${id}-ayuda` : null, errores?.length ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="con-icono">
        {ICONOS[icono]}
        <input
          id={id}
          name={name}
          className={`entrada ${className ?? ""}`}
          aria-invalid={errores?.length ? true : undefined}
          aria-describedby={describe}
          {...resto}
        />
        {accesorio}
      </div>
      {ayuda ? <span id={`${id}-ayuda`} className="ayuda">{ayuda}</span> : null}
      {errores?.length ? <span id={`${id}-error`} className="error-campo">{errores.join(" ")}</span> : null}
    </div>
  );
}

/** Contraseña con botón Mostrar/Ocultar y aviso de Bloq Mayús. */
export function CampoContrasena({
  etiqueta = "Contraseña",
  name = "contrasena",
  errores,
  ayuda,
  autoComplete = "current-password",
  autoFocus = false,
}: {
  etiqueta?: string;
  name?: string;
  errores?: string[] | undefined;
  ayuda?: ReactNode;
  autoComplete?: string;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [mayus, setMayus] = useState(false);
  const revisar = (e: React.KeyboardEvent<HTMLInputElement>) => setMayus(e.getModifierState?.("CapsLock") ?? false);
  return (
    <CampoAcceso
      etiqueta={etiqueta}
      name={name}
      icono="candado"
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      required
      className="con-boton"
      errores={errores}
      onKeyUp={revisar}
      onKeyDown={revisar}
      ayuda={mayus ? "Bloq Mayús está activado." : ayuda}
      accesorio={
        <button type="button" className="ojo" onClick={() => setVisible((v) => !v)} aria-pressed={visible}>
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      }
    />
  );
}

export function Privacidad() {
  return (
    <p className="acceso-privacidad">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />
      </svg>
      Tu trayectoria es privada: solo tú la ves.
    </p>
  );
}
