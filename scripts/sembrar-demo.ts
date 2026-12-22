import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { ejecutarPublicarDestacado } from "@/features/destacados/operaciones";
import { ejecutarConfirmarAutorizacion } from "@/features/cuenta/operaciones";
import { prefijoDe } from "@/features/evidencias/casos-de-uso";
import { ejecutarConfirmarSubida, ejecutarPrepararSubida, type DependenciasEvidencias } from "@/features/evidencias/operaciones";
import { ejecutarActualizarPerfil } from "@/features/perfil/operaciones";
import { ejecutarCompletarRecordatorio, ejecutarCrearRecordatorio } from "@/features/recordatorios/operaciones";
import {
  ejecutarActualizarRegistro,
  ejecutarCrearRegistro,
  ejecutarMarcarReportado,
} from "@/features/registros/operaciones";
import { ejecutarConfirmarCompartir } from "@/features/seguimiento/operaciones";
import { almacenLocal } from "@/server/almacen/local";
import { baseEsLocal, SESION_DEMO } from "@/server/auth/demo";
import { fuenteDeSesionFija } from "@/server/auth/sesion";
import { crearDb, crearPool } from "@/server/db/connection";
import { aplicarMigraciones } from "@/server/db/migrate";
import type { Respuesta } from "@/server/errors";

/**
 * Siembra la cuenta ficticia del modo de presentación. SOLO BASE LOCAL.
 *
 * Borra la cuenta de demostración (y en cascada todo lo suyo) y la vuelve a
 * crear con un perfil y una trayectoria variada: registros completos, con
 * faltantes, reportados y cambiados tras el reporte, más soportes y
 * recordatorios. Todos los datos son ficticios.
 *
 * Uso: npm run demo:sembrar  (con la base de `npm run demo:db` encendida)
 */

function datos<T>(r: Respuesta<T>, que: string): T {
  if (!r.ok) throw new Error(`${que}: ${r.codigo} ${r.mensaje} ${JSON.stringify(r.errores ?? {})}`);
  return r.datos;
}

/** PDF de una página que cualquier visor abre, con el nombre del soporte escrito. */
function pdf(texto: string): Uint8Array<ArrayBuffer> {
  const limpio = texto.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/[\\()]/g, "\\$&");
  const dibujo = `BT /F1 22 Tf 60 740 Td (${limpio}) Tj /F1 12 Tf 0 -32 Td (Documento ficticio para la demostracion de Trayecta) Tj ET`;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let cuerpo = "%PDF-1.4\n";
  const lugares = objetos.map((o, i) => {
    const lugar = cuerpo.length;
    cuerpo += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return lugar;
  });
  const tabla = cuerpo.length;
  cuerpo += `xref\n0 6\n0000000000 65535 f \n${lugares.map((l) => `${String(l).padStart(10, "0")} 00000 n \n`).join("")}`;
  cuerpo += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${tabla}\n%%EOF\n`;
  return new TextEncoder().encode(cuerpo);
}

/** Publicaciones ficticias. Las imágenes de `scripts/demo` son ilustraciones propias. */
const PUBLICACIONES: { imagen?: string; hace: number; datos: Record<string, string> }[] = [
  { hace: 210, datos: { clase: "articulo", titulo: "Aprender a programar resolviendo problemas del barrio", lugar: "Cuadernos Ficticios de Educación", autores: "Ana Ficticia", descripcion: "Un curso inicial cambió los ejercicios de libro por necesidades reales de vecinos y comerciantes.", enlace: "https://example.com/programar-en-el-barrio" } },
  { imagen: "robot", hace: 180, datos: { clase: "foto", titulo: "Puertas abiertas en el laboratorio de robótica", lugar: "Sede Sur, Cali", descripcion: "Estudiantes de colegio programaron un brazo robótico para apilar cubos." } },
  { imagen: "radio", hace: 150, datos: { clase: "foto", titulo: "La investigación también se cuenta en radio", lugar: "Emisora ficticia, Cali", descripcion: "Dos integrantes del semillero explicaron su proyecto en diez minutos y sin tecnicismos." } },
  { hace: 120, datos: { clase: "articulo", titulo: "Alertas tempranas para acompañar a estudiantes de primer semestre", lugar: "Revista Ficticia de Ingeniería", autores: "Laura Muestra, Carlos Ejemplo", descripcion: "Qué señales aparecen antes de que alguien deje la carrera y cómo actuar a tiempo.", enlace: "https://example.com/alertas-tempranas" } },
  { imagen: "campo", hace: 90, datos: { clase: "foto", titulo: "Salida de campo para medir la calidad del agua", lugar: "Río Pance, Cali", descripcion: "El semillero tomó muestras en cinco puntos del río y las comparó con las del año anterior." } },
  { imagen: "taller", hace: 60, datos: { clase: "foto", titulo: "Taller de escritura de artículos", lugar: "Biblioteca, Sede Norte", descripcion: "Cada participante salió con el resumen y la estructura de su próximo artículo." } },
  { hace: 45, datos: { clase: "articulo", titulo: "Gestión de la producción académica con herramientas abiertas", lugar: "Revista Ficticia de Ingeniería", autores: "Ana Ficticia, Carlos Ejemplo", descripcion: "Cómo una hoja compartida y reglas claras reducen el trabajo de última hora.", enlace: "https://example.com/gestion-academica" } },
  { imagen: "carteles", hace: 30, datos: { clase: "foto", titulo: "Muestra de carteles de semilleros", lugar: "Coliseo, Sede Norte", descripcion: "Los semilleros presentaron sus avances y recibieron comentarios de otros grupos." } },
  { imagen: "auditorio", hace: 12, datos: { clase: "foto", titulo: "Encuentro de investigación", lugar: "Auditorio principal, Cali", descripcion: "Una jornada para mostrar resultados y encontrar con quién seguir trabajando." } },
];

const UNIAJC = "Institución Universitaria Antonio José Camacho";

function hoyMas(dias: number): string {
  const f = new Date();
  f.setDate(f.getDate() + dias);
  return f.toISOString().slice(0, 10);
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!baseEsLocal(url)) {
    throw new Error("DATABASE_URL debe apuntar a una base local. Este script nunca corre contra Neon.");
  }

  await aplicarMigraciones(url);
  const pool = crearPool(url as string);
  const db = crearDb(pool);
  const d: DependenciasEvidencias = {
    fuente: fuenteDeSesionFija(SESION_DEMO),
    obtenerDb: () => db,
    obtenerAlmacen: () => almacenLocal,
    // La siembra escribe todo en segundos.
    limitar: async () => {},
  };

  for (const clave of await almacenLocal.listar(prefijoDe(SESION_DEMO.usuarioId))) await almacenLocal.borrar(clave);
  await pool.query(`delete from neon_auth."user" where id = $1`, [SESION_DEMO.usuarioId]);
  // Administradora solo aquí, en la base local: en Neon el rol se asigna desde Neon Auth.
  await pool.query(`alter table neon_auth."user" add column if not exists role text`);
  await pool.query(`insert into neon_auth."user" (id, name, email, "emailVerified", role) values ($1, $2, $3, true, 'admin')`, [
    SESION_DEMO.usuarioId,
    SESION_DEMO.nombre,
    SESION_DEMO.correo,
  ]);

  datos(await ejecutarConfirmarAutorizacion(d, { autoriza: true }), "autorización");
  datos(
    await ejecutarActualizarPerfil(d, {
      tituloProfesional: "Magíster en Ingeniería de Software",
      areaInvestigacion: "Ingeniería de software y educación",
      institucion: UNIAJC,
      resumen:
        "Docente investigadora ficticia. Trabaja en herramientas para la gestión de la producción académica y en metodologías de enseñanza de la programación.",
      nombreCitaciones: "Ficticia, A.",
      areasConocimiento: ["Ingeniería de sistemas y comunicaciones", "Ciencias de la educación"],
      enlaces: { orcid: "0000-0002-1825-0097" },
    }),
    "perfil",
  );

  const crear = async (tipo: string, campos: Record<string, string>) =>
    datos(await ejecutarCrearRegistro(d, { tipo, campos }), `registro ${tipo}`).registro;
  type Creado = Awaited<ReturnType<typeof crear>>;

  /** Los mismos pasos que la app: pedir la subida, guardar el archivo y confirmarla. */
  const soporte = async (r: Creado, nombre: string) => {
    const archivo = pdf(nombre);
    const { id } = datos(
      await ejecutarPrepararSubida(d, { registroTipo: r.clase, registroId: r.id, nombre, tipo: "application/pdf", tamano: archivo.byteLength }),
      `preparar ${nombre}`,
    );
    await almacenLocal.guardar(`${prefijoDe(SESION_DEMO.usuarioId)}${id}`, "application/pdf", archivo);
    datos(await ejecutarConfirmarSubida(d, id), `soporte ${nombre}`);
  };
  const reportar = async (r: Creado) => datos(await ejecutarMarcarReportado(d, { id: r.id }), `reportar ${r.titulo}`);

  // Completo, con soporte y ya reportado en CvLAC.
  const articulo = await crear("articulo", {
    titulo: "Gestión de la producción académica con herramientas abiertas",
    revista: "Revista Ficticia de Ingeniería",
    issn: "0317-8471",
    doi: "10.0000/rfi.2025.014",
    fecha: "2025-06",
    coautores: "Ficticia, Ana\nEjemplo, Carlos",
    volumen: "12",
    fasciculo: "2",
    paginaInicial: "45",
    paginaFinal: "61",
    idioma: "Español",
    medioDivulgacion: "Electrónico",
  });
  await soporte(articulo, "articulo-publicado.pdf");
  await reportar(articulo);

  // Una ponencia dentro de su evento, los dos completos: lista para el bot.
  const evento = await crear("evento_cientifico", {
    titulo: "Encuentro Ficticio de Investigación",
    tipoEvento: "Encuentro",
    ambito: "Nacional",
    ciudad: "Cali",
    fechaInicio: "2025-10-08",
    fechaFin: "2025-10-10",
    lugar: "Auditorio principal",
    roles: "Ponente",
    institucion: UNIAJC,
  });
  const ponencia = await crear("evento_presentacion", {
    titulo: "Trazabilidad de productos de investigación en instituciones universitarias",
    dentro: evento.titulo,
    subtipo: "Ponencia",
    fechaPresentacion: "2025-10-09",
    idioma: "Español",
  });
  await soporte(ponencia, "certificado-ponencia.pdf");

  // Reportado y luego cambiado: queda para actualizar en CvLAC.
  const software = await crear("software", {
    titulo: "Trayecta Lite",
    fecha: "2024-11",
    ciudad: "Cali",
    productoTiene: "Ninguno",
    url: "https://ejemplo.test/trayecta-lite",
    institucionFinanciadora: UNIAJC,
    analisis: "Entrevistas ficticias con investigadores para conocer cómo guardan sus soportes.",
    diseno: "Prototipo navegable y modelo de datos.",
    implementacion: "Aplicación web con base de datos relacional.",
    validacion: "Prueba con ocho docentes ficticios.",
  });
  await soporte(software, "registro-software.pdf");
  await reportar(software);
  datos(await ejecutarActualizarRegistro(d, { id: software.id, campos: { validacion: "Prueba con doce docentes ficticios durante un mes." } }), "actualizar software");

  // Con faltantes: sin volumen, páginas ni DOI.
  const articulo2 = await crear("articulo", {
    titulo: "Enseñanza de la programación con proyectos reales",
    revista: "Cuadernos Ficticios de Educación",
    issn: "2049-3630",
    fecha: "2026-03",
    coautores: "Ficticia, Ana",
  });

  // Con faltantes: el ISBN y las disciplinas.
  await crear("libro", {
    titulo: "Fundamentos de ingeniería de software para docentes",
    editorial: "Editorial Ficticia",
    fecha: "2023-08",
    coautores: "Ficticia, Ana\nMuestra, Laura",
    ciudad: "Cali",
  });

  const tesis = await crear("trabajo_dirigido", {
    titulo: "Sistema de recomendación de cursos electivos",
    fechaInicio: "2025-02",
    fechaFin: "2025-12",
    institucion: UNIAJC,
    programaAcademico: "Ingeniería de Sistemas",
    orientados: "Ejemplo, Pedro",
  });

  const proyecto = await crear("proyecto", {
    titulo: "Plataforma de seguimiento a la producción investigativa",
    tipo: "Investigación y desarrollo",
    participacion: "Investigador principal",
    fechaInicio: "2025-02",
    financiacion: "Financiado",
    fuenteFinanciacion: "Interna",
    institucion: UNIAJC,
  });
  await soporte(proyecto, "acta-inicio-proyecto.pdf");

  await crear("contenido_audiovisual", {
    titulo: "Cómo preparar tu CvLAC antes de la convocatoria",
    fecha: "2026-05",
    ciudad: "Cali",
    medioVerificacion: "https://ejemplo.test/video-cvlac",
  });

  // Perfil CvLAC.
  const formacion = await crear("formacion_academica", {
    titulo: "Magíster en Ingeniería de Software",
    nivel: "Maestría",
    institucion: "Universidad Ficticia del Valle",
    municipio: "Cali",
    intensidadHoraria: "20",
    fechaInicio: "2018-02",
    fechaGraduacion: "2020-06",
  });
  await soporte(formacion, "diploma-maestria.pdf");
  await reportar(formacion);

  await crear("experiencia", {
    institucion: UNIAJC,
    fechaInicio: "2021-01",
    esActual: "Sí",
    informacionAdicional: "Docente tiempo completo",
  });
  await crear("linea_investigacion", { nombre: "Ingeniería de software educativo", objeto: "Herramientas y métodos para enseñar a construir software." });

  await reportar(await crear("idioma", { idioma: "Inglés", lectura: "Bueno", escritura: "Aceptable", habla: "Aceptable", escucha: "Bueno" }));

  // Recordatorios.
  const recordar = async (titulo: string, dias: number, de: Creado | null, motivo: string | null, nota?: string) =>
    datos(
      await ejecutarCrearRecordatorio(d, { titulo, nota, fecha: hoyMas(dias), registroTipo: de?.clase, registroId: de?.id, motivo }),
      `recordatorio ${titulo}`,
    ).recordatorio;
  await recordar("Pedir el volumen y las páginas a la revista", 3, articulo2, "campos", "Escribir al comité editorial.");
  await recordar("Subir el acta de sustentación", 7, tesis, "soporte");
  await recordar("Actualizar el software en CvLAC", -2, software, "reporte");
  const hecho = await recordar("Revisar la convocatoria de medición", -10, null, null);
  datos(await ejecutarCompletarRecordatorio(d, hecho.id, { completado: true }), "completar recordatorio");

  // La base es local y de demostración: las publicaciones se rehacen completas.
  await pool.query("delete from destacado");
  for (const { imagen, hace, datos: campos } of PUBLICACIONES) {
    const f = new FormData();
    for (const [k, v] of Object.entries({ ...campos, fecha: hoyMas(-hace), permiso: "si" })) f.set(k, v);
    if (imagen) {
      const bytes = new Uint8Array(await readFile(path.join(process.cwd(), "scripts", "demo", `${imagen}.jpg`)));
      f.set("archivo", new File([bytes], `${imagen}.jpg`, { type: "image/jpeg" }));
    }
    datos(await ejecutarPublicarDestacado(d, f), `publicación ${campos.titulo}`);
  }

  await sembrarIntegrantes(pool, db);

  await pool.end();
  console.log(`Cuenta de presentación lista: ${SESION_DEMO.nombre} (${SESION_DEMO.correo}).`);
}

/** Integrantes ficticios que comparten su avance, para el seguimiento. Se rehacen sin tocar lo demás. */
const INTEGRANTES = [
  { nombre: "Laura Muestra", grupo: "grintic", comparte: true, listos: 3, faltan: [["articulo", { titulo: "Interfaces accesibles para personas mayores", revista: "Revista Ficticia de Diseño", fecha: "2025-09" }], ["libro", { titulo: "Pruebas de software paso a paso", editorial: "Editorial Ficticia", fecha: "2024-05" }]] },
  { nombre: "Carlos Ejemplo", grupo: "grintic", comparte: true, listos: 1, faltan: [["articulo", { titulo: "Sensores de bajo costo para el aula", revista: "Cuadernos Ficticios", fecha: "2026-02" }], ["proyecto", { titulo: "Red de estaciones de clima escolar", fechaInicio: "2025-01" }], ["libro", { titulo: "Electrónica para semilleros", editorial: "Editorial Ficticia", fecha: "2023-11" }], ["experiencia", { institucion: "Institución Ficticia", fechaInicio: "2020-02" }]] },
  { nombre: "Marta Prueba", grupo: "gip", comparte: true, listos: 2, faltan: [] },
  { nombre: "Julián Modelo", grupo: "gices", comparte: false, listos: 1, faltan: [] },
] as const;

async function sembrarIntegrantes(pool: ReturnType<typeof crearPool>, db: ReturnType<typeof crearDb>): Promise<void> {
  for (const [n, p] of INTEGRANTES.entries()) {
    const correo = `integrante${n + 1}.ficticio@ejemplo.test`;
    await pool.query(`delete from neon_auth."user" where email = $1`, [correo]);
    const usuarioId = randomUUID();
    await pool.query(`insert into neon_auth."user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`, [usuarioId, p.nombre, correo]);
    const d = { fuente: fuenteDeSesionFija({ usuarioId, nombre: p.nombre, correo, correoVerificado: true }), obtenerDb: () => db };
    datos(await ejecutarActualizarPerfil(d, { grupo: p.grupo, institucion: UNIAJC }), `perfil de ${p.nombre}`);
    if (p.comparte) datos(await ejecutarConfirmarCompartir(d, { comparte: true }), `permiso de ${p.nombre}`);
    for (const [tipo, campos] of p.faltan) datos(await ejecutarCrearRegistro(d, { tipo, campos }), `registro de ${p.nombre}`);
    for (let i = 0; i < p.listos; i++) {
      const { registro } = datos(await ejecutarCrearRegistro(d, { tipo: "idioma", campos: { idioma: ["Inglés", "Portugués", "Francés"][i], lectura: "Bueno", escritura: "Bueno", habla: "Bueno", escucha: "Bueno" } }), `idioma de ${p.nombre}`);
      if (i) datos(await ejecutarMarcarReportado(d, { id: registro.id }), `reporte de ${p.nombre}`);
    }
  }
}

/** `npm run demo:sembrar -- integrantes`: solo ellos, sin rehacer la cuenta de Ana. */
async function soloIntegrantes(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url || !baseEsLocal(url)) throw new Error("La siembra solo corre contra una base local.");
  await aplicarMigraciones(url);
  const pool = crearPool(url);
  await sembrarIntegrantes(pool, crearDb(pool));
  await pool.end();
  console.log("Integrantes ficticios listos.");
}

(process.argv[2] === "integrantes" ? soloIntegrantes() : main()).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
