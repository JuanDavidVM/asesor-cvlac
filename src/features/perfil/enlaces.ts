/**
 * Redes sociales académicas e identificadores de autor, como los lista CvLAC
 * (docs/referencia-cvlac.md). Módulo puro: lo usan tabla, validación y Frontend.
 */
export const TIPOS_ENLACE = [
  "google_scholar",
  "researchgate",
  "ssrn",
  "academia_edu",
  "mendeley",
  "linkedin",
  "repositorio_disciplinar",
  "repositorio_institucional",
  "orcid",
  "scopus",
  "researcher_id",
  "otro_identificador",
] as const;

export type TipoEnlace = (typeof TIPOS_ENLACE)[number];

export const ENLACES: Record<TipoEnlace, { etiqueta: string; grupo: "red" | "identificador" }> = {
  google_scholar: { etiqueta: "Google Scholar", grupo: "red" },
  researchgate: { etiqueta: "ResearchGate", grupo: "red" },
  ssrn: { etiqueta: "Social Sciences Research Network (SSRN)", grupo: "red" },
  academia_edu: { etiqueta: "Academia.edu", grupo: "red" },
  mendeley: { etiqueta: "Mendeley", grupo: "red" },
  linkedin: { etiqueta: "LinkedIn", grupo: "red" },
  repositorio_disciplinar: { etiqueta: "Repositorio disciplinar", grupo: "red" },
  repositorio_institucional: { etiqueta: "Repositorio institucional", grupo: "red" },
  orcid: { etiqueta: "ORCID", grupo: "identificador" },
  scopus: { etiqueta: "Autor ID (Scopus)", grupo: "identificador" },
  researcher_id: { etiqueta: "ResearcherID (Web of Science)", grupo: "identificador" },
  otro_identificador: { etiqueta: "Otro identificador", grupo: "identificador" },
};

export const esTipoEnlace = (valor: string): valor is TipoEnlace =>
  (TIPOS_ENLACE as readonly string[]).includes(valor);

const PATRON_ORCID = /^(?:https?:\/\/(?:www\.)?orcid\.org\/)?(\d{4})-?(\d{4})-?(\d{4})-?(\d{3}[\dX])\/?$/i;

/**
 * Normaliza un ORCID escrito como identificador o como enlace a
 * `https://orcid.org/0000-0000-0000-0000`, y comprueba su dígito de control
 * (ISO 7064 11,2). Devuelve `null` si no es un ORCID válido.
 */
export function normalizarOrcid(valor: string): string | null {
  const partes = PATRON_ORCID.exec(valor.trim());
  if (!partes) return null;
  const digitos = partes.slice(1, 5).join("").toUpperCase();

  let total = 0;
  for (const caracter of digitos.slice(0, 15)) total = (total + Number(caracter)) * 2;
  const resto = (12 - (total % 11)) % 11;
  const control = resto === 10 ? "X" : String(resto);
  if (control !== digitos[15]) return null;

  return `https://orcid.org/${digitos.match(/.{4}/g)!.join("-")}`;
}
