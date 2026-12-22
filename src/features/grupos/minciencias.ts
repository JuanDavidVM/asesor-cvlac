/**
 * Requisitos oficiales de MinCiencias. Módulo puro.
 *
 * Fuente: Anexo 1 de la Convocatoria nacional para el reconocimiento y medición de
 * grupos e investigadores, 2024 (M601PR04G01, versión 02). Leído el 2026-12-22.
 *  - Investigadores: Tabla 1, páginas 45 a 47.
 *  - Grupo reconocido: 2.1.1, página 41. Categorías: 3.14, páginas 129 y 130.
 *  - Pesos del Indicador de Grupo: 3.10, página 127.
 *
 * Cada convocatoria puede cambiarlos: al salir una nueva, se revisa este archivo.
 * Lo que Trayecta no puede comprobar (si un producto es tipo A o TOP, los
 * cuartiles) queda como «revisar»: nunca se adivina.
 */
export const FUENTE = {
  nombre: "Anexo 1 de la Convocatoria de MinCiencias, 2024",
  url: "https://minciencias.gov.co/sites/default/files/upload/convocatoria/m601pr04g01_modelo_medicion_grupos_investigacion_tecnologica_o_innovacion_y_reconocimiento_investigadores_-_2024_1.pdf",
};

/** Tipos de Trayecta que son nuevo conocimiento o desarrollo tecnológico e innovación (2.2.1 y 2.2.2). */
export const CUENTAN = new Set([
  "articulo", "nota_cientifica", "libro", "capitulo_libro", "variedad_vegetal", "nueva_raza", "poblacion_mejorada", "obra_producto",
  "diseno_industrial", "circuito_integrado", "software", "planta_piloto", "prototipo", "signo_distintivo", "producto_nutraceutico", "registro_cientifico",
  "empresa_base_tecnologica", "empresa_creativa", "innovacion_gestion", "innovacion_procesos", "norma_regulacion", "reglamento_tecnico", "protocolo_vigilancia", "concepto_tecnico", "licencia_obra",
]);

export interface Requisito {
  texto: string;
  estado: "cumple" | "falta" | "revisar";
  /** Lo que ya está en CvLAC, que es lo único que ve MinCiencias. */
  tiene?: number;
  pide?: number;
  /** Lo que está en Trayecta y falta llevar. */
  porLlevar?: number;
  ayuda?: string;
  href?: string;
}
export interface Nivel {
  clave: "junior" | "asociado" | "senior";
  nombre: string;
  requisitos: Requisito[];
  /** Todo lo que Trayecta puede comprobar está. */
  completo: boolean;
}

interface Registro {
  tipo: string;
  estado: string;
  anio: number | null;
  campos: Record<string, string>;
}
const normal = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const enCvlac = (r: Registro) => r.estado === "reportado" || r.estado === "actualizar";

/** Cuenta para un requisito: lo que ya está en CvLAC y lo que falta llevar. */
function contar(texto: string, pide: number, de: Registro[], ayuda: string, href: string): Requisito {
  const tiene = de.filter(enCvlac).length;
  const porLlevar = de.length - tiene;
  return { texto, pide, tiene, porLlevar, estado: tiene >= pide ? "cumple" : "falta", ayuda, href: porLlevar ? "/copiar" : href };
}

/** El camino de una persona, nivel por nivel, con lo que tiene en Trayecta. */
export function caminoDe(registros: readonly Registro[], hasta: number): Nivel[] {
  const desde = (anios: number) => hasta - anios + 1;
  const terminado = (r: Registro) => Number((r.campos.fechaFin ?? "").slice(0, 4)) || 0;
  const estudios = registros.filter((r) => r.tipo === "formacion_academica" && r.campos.fechaGraduacion);
  const doctorado = estudios.filter((r) => /doctor/.test(normal(r.campos.nivel ?? "")));
  const maestria = estudios.filter((r) => /maestr|magist|especialidad (clinica|medica)/.test(normal(r.campos.nivel ?? "")));
  const productos = registros.filter((r) => CUENTAN.has(r.tipo));
  const recientes = productos.filter((r) => (r.anio ?? 0) >= desde(5) && r.anio! <= hasta);

  const titulo = (texto: string, de: Registro[], otra: string): Requisito => ({
    texto,
    estado: de.some(enCvlac) ? "cumple" : "falta",
    ayuda: de.length && !de.some(enCvlac) ? "Ya lo tienes aquí: llévalo a CvLAC." : otra,
    href: de.length ? "/copiar" : "/registros/nuevo?tipo=formacion_academica",
  });
  const tipoA = (texto: string): Requisito => ({ texto, estado: "revisar", ayuda: "Trayecta no puede saberlo. Por ejemplo, un artículo en una revista de categoría B o C, o un prototipo industrial." });
  const dirigidos = (nivel: string, anios: number) => registros.filter((r) => r.tipo === "trabajo_dirigido" && normal(r.campos.tipoTrabajo ?? "").includes(nivel) && terminado(r) >= desde(anios) && terminado(r) <= hasta);
  /** Basta con una de las opciones: se muestra la que va más avanzada. */
  const direccion = (texto: string, opciones: [string, number][], anios: number): Requisito => {
    const o = opciones.map(([n, pide]) => ({ pide, de: dirigidos(n, anios) })).sort((a, b) => b.de.filter(enCvlac).length / b.pide - a.de.filter(enCvlac).length / a.pide || b.de.length / b.pide - a.de.length / a.pide || a.pide - b.pide);
    return contar(texto, o[0]!.pide, o[0]!.de, "Cuentan los terminados. Basta con una de las opciones.", "/registros/nuevo?tipo=trabajo_dirigido");
  };
  const cuatro = (texto: string) => contar(texto, 4, recientes, "Artículos, libros, capítulos, software, prototipos y demás productos de esas dos clases.", "/registros/nuevo?tipo=articulo");
  const conSiete = productos.filter(enCvlac).length >= 7 && estudios.length > 0;

  const niveles: Omit<Nivel, "completo">[] = [
    {
      clave: "junior",
      nombre: "Investigador Junior",
      requisitos: [
        conSiete && !doctorado.length && !maestria.length ? { texto: "Pregrado con 7 productos en tu trayectoria", estado: "cumple" } : titulo("Maestría, especialidad clínica o doctorado terminados", [...doctorado, ...maestria], "También sirve un pregrado con 7 productos en tu trayectoria."),
        cuatro("4 productos de nuevo conocimiento o desarrollo tecnológico en 5 años"),
        tipoA("1 producto tipo A en tu trayectoria"),
      ],
    },
    {
      clave: "asociado",
      nombre: "Investigador Asociado",
      requisitos: [
        titulo("Maestría, especialidad clínica o doctorado terminados", [...doctorado, ...maestria], "También sirven 7 productos tipo A en tu trayectoria."),
        tipoA("3 productos tipo A en 10 años"),
        cuatro("4 productos más, de cualquier tipo de esas clases, en 5 años"),
        direccion("Dirigir 1 tesis de doctorado, 2 de maestría u 8 trabajos de pregrado en 5 años", [["doctorado", 1], ["maestria", 2], ["pregrado", 8]], 5),
      ],
    },
    {
      clave: "senior",
      nombre: "Investigador Sénior",
      requisitos: [
        titulo("Doctorado terminado", doctorado, "También sirven 15 productos tipo A en tu trayectoria."),
        tipoA("10 productos tipo TOP o tipo A en 10 años"),
        direccion("Dirigir 1 tesis de doctorado o 4 de maestría en 10 años", [["doctorado", 1], ["maestria", 4]], 10),
      ],
    },
  ];
  return niveles.map((n) => ({ ...n, completo: n.requisitos.every((r) => r.estado !== "falta") }));
}
/** El primer nivel al que todavía le falta algo comprobable; si no hay, el último. */
export const siguienteNivel = (niveles: readonly Nivel[]) => niveles.find((n) => !n.completo) ?? niveles.at(-1)!;

// ---------- Grupos ----------

/** Cuánto suma cada clase de producto al Indicador de Grupo (3.10). */
export const PESOS: readonly [string, string][] = [
  ["Productos TOP: artículos A1 y A2, libros y capítulos A1 y A, patentes", "3,7"],
  ["Productos tipo A: artículos B y C, entre otros", "2,3"],
  ["Apropiación social del conocimiento", "1,5"],
  ["Formación de recurso humano, tipo A", "1"],
  ["Divulgación pública de la ciencia", "0,5"],
  ["Productos tipo B", "0,4"],
  ["Cooperación con otros grupos", "0,3"],
  ["Formación de recurso humano, tipo B", "0,2"],
  ["Cohesión: autoría entre integrantes", "0,1"],
];

const CATEGORIAS = {
  C: { anios: 2, posicion: null },
  B: { anios: 3, posicion: "Estar en el 75 % superior de su área" },
  A: { anios: 5, posicion: "Estar en el 50 % superior de su área" },
  A1: { anios: 5, posicion: "Estar en el 25 % superior de su área, también en productos TOP" },
} as const;
export type Categoria = keyof typeof CATEGORIAS;
export const siguienteCategoria = (c: string | null): Categoria => (c === "C" ? "B" : c === "B" ? "A" : c === "A" || c === "A1" ? "A1" : "C");

/** Lo que pide una categoría, con lo que se puede comprobar en la página pública del grupo. */
export function requisitosDeCategoria(c: Categoria, g: { desde: number }, contarZonas: (zonas: string[]) => number, hasta: number): Requisito[] {
  const edad = hasta - g.desde;
  const minimo = Math.min(5, Math.max(1, edad));
  const cifra = (texto: string, pide: number, tiene: number, ayuda?: string): Requisito => ({ texto, pide, tiene, estado: tiene >= pide ? "cumple" : "falta", ...(ayuda ? { ayuda } : {}) });
  const { anios, posicion } = CATEGORIAS[c];
  return [
    cifra(`Tener ${anios} años o más`, anios, edad),
    cifra("1 producto de nuevo conocimiento o desarrollo tecnológico por año", minimo, contarZonas(["articulos", "libros", "tecnologia"])),
    cifra("Algo de apropiación social o divulgación", 1, contarZonas(["apropiacion", "circulacion"])),
    c === "C" ? cifra("Algo de formación de estudiantes", 1, contarZonas(["formacion"])) : { texto: c === "B" ? "Formación tipo A, o estar en el 50 % superior en formación tipo B" : "Formación de recurso humano tipo A", estado: "revisar" as const },
    { texto: "Al menos 1 producto TOP o tipo A", estado: "revisar" as const },
    ...(posicion ? [{ texto: posicion, estado: "revisar" as const, ayuda: "Depende de los demás grupos del país en la misma área." }] : []),
    ...(c === "C" ? [] : [
      { texto: c === "B" ? "1 integrante con reconocimiento de investigador o con doctorado, contratado y residente en Colombia" : "1 investigador Asociado, Sénior o Emérito, contratado y residente en Colombia", estado: "revisar" as const },
      { texto: "Productos con dos o más integrantes como autores", estado: "revisar" as const },
    ]),
    { texto: "1 proyecto en ejecución", estado: "revisar" as const },
  ];
}
