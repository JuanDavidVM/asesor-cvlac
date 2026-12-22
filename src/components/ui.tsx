import type { InputHTMLAttributes, ReactNode } from "react";

import { ETIQUETA_ESTADO, type Estado } from "@/features/registros/catalogo";

/** La marca: una T cuya barra termina en la esquina doblada de un documento. */
export function Marca({ tamano = 26, claro = false }: { tamano?: number; claro?: boolean }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <rect width="26" height="26" rx="6.5" fill={claro ? "#FFFFFF" : "var(--azul)"} />
      <path d="M5.5 6h11.2l3.8 3.8v1.4h-5.2V20h-4.6v-8.8H5.5z" fill={claro ? "var(--azul)" : "#FFFFFF"} />
    </svg>
  );
}

/** Logotipo de Trayecta: la marca y el nombre. */
export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="logo" style={{ color: claro ? "#FFFFFF" : "var(--tinta)" }}>
      <Marca claro={claro} />
      Trayecta
    </span>
  );
}

/** Color de cada familia de producto (mismos tokens que `--f-*`). */
export const COLOR_FAMILIA: Record<string, string> = {
  gnc: "var(--f-gnc)",
  dti: "var(--f-dti)",
  asc: "var(--f-asc)",
  frh: "var(--f-frh)",
  per: "var(--f-per)",
};

export function PildoraEstado({ estado }: { estado: Estado }) {
  return <span className={`pildora estado-${estado}`}>{ETIQUETA_ESTADO[estado]}</span>;
}

export function Aviso({ tipo = "info", children }: { tipo?: "error" | "ok" | "info"; children: ReactNode }) {
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

type PropsCampo = InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  name: string;
  errores?: string[] | undefined;
  ayuda?: string | undefined;
};

/** Campo de texto con etiqueta, ayuda y errores asociados por `aria-describedby`. */
export function Campo({ etiqueta, name, errores, ayuda, required, id, ...resto }: PropsCampo) {
  const idCampo = id ?? `campo-${name}`;
  const idAyuda = `${idCampo}-ayuda`;
  const idError = `${idCampo}-error`;
  const describe = [ayuda ? idAyuda : null, errores?.length ? idError : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="campo">
      <label htmlFor={idCampo}>
        {etiqueta}
        {required ? <span className="req" aria-hidden="true">*</span> : null}
      </label>
      <input
        id={idCampo}
        name={name}
        className="entrada"
        required={required}
        aria-invalid={errores?.length ? true : undefined}
        aria-describedby={describe}
        {...resto}
      />
      {ayuda ? <span id={idAyuda} className="ayuda">{ayuda}</span> : null}
      {errores?.length ? <span id={idError} className="error-campo">{errores.join(" ")}</span> : null}
    </div>
  );
}

/** Fecha corta en español: `12 mar 2026`. */
export function fechaCorta(valor: string | Date): string {
  const d = typeof valor === "string" ? new Date(valor.length === 10 ? `${valor}T12:00:00` : valor) : valor;
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}

/** `2025-08` → `ago 2025`. */
export function mesCorto(valor: string): string {
  const [a, m] = valor.split("-");
  if (!a || !m) return valor;
  return new Date(Number(a), Number(m) - 1, 1).toLocaleDateString("es-CO", { month: "short", year: "numeric" });
}

export function pesoLegible(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
