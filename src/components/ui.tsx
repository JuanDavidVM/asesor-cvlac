import type { InputHTMLAttributes, ReactNode } from "react";

import { ETIQUETA_ESTADO, type Estado } from "@/features/registros/catalogo";

/** Logotipo de Trayecta: una línea que sube por hitos. */
export function Logo({ claro = false }: { claro?: boolean }) {
  const color = claro ? "#FFFFFF" : "var(--azul)";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontWeight: 650, fontSize: 18, letterSpacing: "-0.02em" }}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect width="26" height="26" rx="8" fill={color} />
        <path d="M6 18 L11 13 L14 15.5 L20 8" stroke={claro ? "var(--azul)" : "#FFFFFF"} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="8" r="2" fill={claro ? "var(--azul)" : "#FFFFFF"} />
      </svg>
      <span style={{ color: claro ? "#FFFFFF" : "var(--tinta)" }}>Trayecta</span>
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
