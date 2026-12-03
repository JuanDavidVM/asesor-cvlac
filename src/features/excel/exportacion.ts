import { ESTILO, escribirXlsx, type Celda, type Hoja } from "@/features/excel/libro";
import { ETIQUETA_ESTADO, FAMILIAS, tipoPorClave, type Estado } from "@/features/registros/catalogo";

/**
 * Libros de Excel que descarga el investigador. Módulo puro.
 */

/** Lo mínimo de un registro que necesita la exportación (coincide con `RegistroVista`). */
export interface RegistroExportable {
  codigo: string;
  tipo: string;
  familia: string;
  titulo: string;
  anio: number | null;
  estado: Estado;
  faltantes: { etiqueta: string }[];
  evidencias: number;
  actualizadoEn: string;
}

const ESTILO_ESTADO: Record<Estado, number> = {
  reportado: ESTILO.estadoReportado,
  preparado: ESTILO.estadoPreparado,
  pendiente: ESTILO.estadoPendiente,
  actualizar: ESTILO.estadoActualizar,
};

const ENCABEZADO_ALTOS = [30, 18, 8, 26];

function fechaCorta(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
}

/** Nombre de archivo sugerido para la exportación. */
export function nombreExportacion(fecha: Date = new Date()): string {
  return `trayecta-registros-${fechaCorta(fecha)}.xlsx`;
}

/**
 * Libro con dos hojas: «Registros» (una fila por registro, con estado en color
 * y lo que falta) y «Resumen» (totales por familia con fórmulas).
 */
export function libroDeRegistros(registros: readonly RegistroExportable[], { fecha = new Date(), titular = "" } = {}): Uint8Array {
  const n = registros.length;
  const encabezados = ["Código", "Título", "Tipo", "Familia", "Estado", "Año", "Completitud", "Evidencias", "Qué falta", "Actualizado"];
  const filas: (Celda | null)[][] = [
    [{ v: "Mis registros · Trayecta", s: ESTILO.titulo }],
    [{ v: [titular, `exportado el ${fechaCorta(fecha)}`, `${n} ${n === 1 ? "registro" : "registros"}`].filter(Boolean).join(" · "), s: ESTILO.subtitulo }],
    [],
    encabezados.map((v) => ({ v, s: ESTILO.encabezado })),
  ];

  registros.forEach((r, i) => {
    const banda = i % 2 === 1;
    const tipo = tipoPorClave(r.tipo);
    const total = (tipo?.campos.filter((c) => c.requerido).length ?? 0) + (tipo?.requiereSoporte ? 1 : 0);
    const completitud = total ? Math.max(0, Math.round(((total - r.faltantes.length) / total) * 100) / 100) : 1;
    const falta = r.faltantes.map((f) => f.etiqueta).join(", ");
    filas.push([
      { v: r.codigo, s: banda ? ESTILO.codigoBanda : ESTILO.codigo },
      { v: r.titulo, s: banda ? ESTILO.textoBanda : ESTILO.texto },
      { v: tipo?.nombre ?? r.tipo, s: banda ? ESTILO.textoBanda : ESTILO.texto },
      { v: FAMILIAS.find((f) => f.clave === r.familia)?.nombre ?? r.familia, s: banda ? ESTILO.textoBanda : ESTILO.texto },
      { v: ETIQUETA_ESTADO[r.estado], s: ESTILO_ESTADO[r.estado] },
      { v: r.anio ?? "", s: banda ? ESTILO.centroBanda : ESTILO.centro },
      { v: completitud, s: banda ? ESTILO.porcentajeBanda : ESTILO.porcentaje },
      { v: r.evidencias, s: banda ? ESTILO.centroBanda : ESTILO.centro },
      { v: falta || "Nada", s: falta ? (banda ? ESTILO.faltaBanda : ESTILO.falta) : banda ? ESTILO.textoBanda : ESTILO.texto },
      { v: r.actualizadoEn.slice(0, 10), s: banda ? ESTILO.centroBanda : ESTILO.centro },
    ]);
  });

  const resumen: (Celda | null)[][] = [
    [{ v: "Resumen por familia", s: ESTILO.titulo }],
    [{ v: "Calculado a partir de la hoja «Registros»", s: ESTILO.subtitulo }],
    [],
    ["Familia", "Registros", "Reportados", "Preparados", "Pendientes", "Por actualizar"].map((v) => ({ v, s: ESTILO.encabezado })),
  ];
  FAMILIAS.forEach((f, i) => {
    const banda = i % 2 === 1;
    const de = registros.filter((r) => r.familia === f.clave);
    const cuenta = (e: Estado) => de.filter((r) => r.estado === e).length;
    const centro = banda ? ESTILO.centroBanda : ESTILO.centro;
    resumen.push([
      { v: f.nombre, s: banda ? ESTILO.textoBanda : ESTILO.texto },
      { v: de.length, s: centro },
      { v: cuenta("reportado"), s: centro },
      { v: cuenta("preparado"), s: centro },
      { v: cuenta("pendiente"), s: centro },
      { v: cuenta("actualizar"), s: centro },
    ]);
  });
  const ultima = 4 + FAMILIAS.length;
  resumen.push([{ v: "Total", s: ESTILO.total }, ...["B", "C", "D", "E", "F"].map((c) => ({ f: `SUM(${c}5:${c}${ultima})`, s: ESTILO.totalCentro }))]);

  const hojas: Hoja[] = [
    {
      nombre: "Registros",
      anchos: [12, 54, 26, 22, 14, 10, 16, 14, 36, 16],
      filas,
      altos: ENCABEZADO_ALTOS,
      fijas: 4,
      filtro: `A4:J${4 + Math.max(1, n)}`,
      combinadas: ["A1:J1", "A2:J2"],
    },
    { nombre: "Resumen", pestana: "1D6F42", anchos: [26, 12, 13, 13, 13, 16], filas: resumen, altos: ENCABEZADO_ALTOS, fijas: 4, combinadas: ["A1:F1", "A2:F2"] },
  ];
  return escribirXlsx(hojas, fecha);
}

/** Plantilla sugerida para llevar la producción en Excel e importarla después. */
export function libroPlantilla(fecha: Date = new Date()): Uint8Array {
  const encabezados = ["Título", "Tipo de producto", "Revista, editorial o evento", "Año", "ISSN / ISBN", "DOI", "Autores", "Mi rol", "Soporte (archivo)", "Notas"];
  const ejemplos = [
    ["Ejemplo: análisis ficticio de deserción", "Artículo", "Revista Ficticia", 2025, "1234-5678", "10.0000/ficticio", "A. Ficticia", "Autora principal", "articulo.pdf", "Borra esta fila"],
    ["Ejemplo: ponencia ficticia en un encuentro", "Ponencia", "Encuentro ficticio de semilleros", 2026, "", "", "A. Ficticia", "Ponente", "certificado.pdf", "Borra esta fila"],
  ];
  const vacias = 40;
  const filas: (Celda | null)[][] = [
    [{ v: "Mi producción · plantilla de Trayecta", s: ESTILO.titulo }],
    [{ v: "Una fila por producto. Puedes cambiar el orden o el nombre de las columnas: Trayecta las reconoce al importar.", s: ESTILO.subtitulo }],
    [],
    encabezados.map((v) => ({ v, s: ESTILO.encabezado })),
    ...ejemplos.map((f) => f.map((v) => ({ v, s: ESTILO.ejemplo }))),
    ...Array.from({ length: vacias }, (_, i) => encabezados.map(() => ({ s: i % 2 ? ESTILO.textoBanda : ESTILO.texto }))),
  ];
  const guia = [
    "1. Escribe una fila por producto: artículo, ponencia, proyecto, curso, software o cargo.",
    "2. En «Tipo de producto» elige de la lista. Si escribes otro nombre, Trayecta intenta reconocerlo.",
    "3. Si pones el mes (por ejemplo 2025-08), el registro queda con la fecha que pide CvLAC.",
    "4. En «Soporte» escribe el nombre del archivo. Los PDF se adjuntan después en Evidencias.",
    "5. No importa el orden de las columnas: al importar puedes corregir lo que no se reconozca.",
    "6. Borra las filas de ejemplo antes de importar.",
  ];
  return escribirXlsx(
    [
      {
        nombre: "Mi producción",
        pestana: "1D6F42",
        anchos: [48, 23, 30, 10, 18, 24, 24, 18, 22, 26],
        filas,
        altos: ENCABEZADO_ALTOS,
        fijas: 4,
        filtro: `A4:J${4 + ejemplos.length + vacias}`,
        combinadas: ["A1:J1", "A2:J2"],
        listas: [
          {
            rango: "B5:B400",
            opciones: ["Artículo", "Capítulo de libro", "Libro", "Ponencia", "Taller", "Proyecto", "Curso", "Diplomado", "Software", "Experiencia"],
          },
        ],
      },
      { nombre: "Cómo llenarla", anchos: [110], filas: [[{ v: "Cómo llenar la plantilla", s: ESTILO.titulo }], [], ...guia.map((v) => [{ v, s: ESTILO.texto }])], altos: [30] },
    ],
    fecha,
  );
}
