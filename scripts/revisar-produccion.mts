import { config as cargarEnv } from "dotenv";
import { readFileSync } from "node:fs";

import { baseEsLocal, SESION_DEMO } from "@/server/auth/demo";
import { crearPool } from "@/server/db/connection";

/**
 * Revisión antes y después de publicar. SOLO LEE: no cambia nada, y nunca
 * imprime claves, correos ni la cadena de conexión.
 *
 *   npm run produccion:revisar -- .env.produccion
 *   npm run produccion:revisar -- .env.produccion https://asesor-cvlac.vercel.app
 *
 * El archivo lleva las variables de producción. Git ignora todo `.env*`. Con la
 * dirección, además comprueba lo que ya está publicado.
 */
const [archivo = ".env.produccion", direccion] = process.argv.slice(2);
let fallas = 0;
let avisos = 0;
const di = (nivel: "bien" | "FALLA" | "aviso", texto: string) => {
  if (nivel === "FALLA") fallas += 1;
  if (nivel === "aviso") avisos += 1;
  console.log(`  ${nivel.padEnd(6)} ${texto}`);
};
const comprobar = (ok: boolean, bien: string, mal: string, nivel: "FALLA" | "aviso" = "FALLA") => di(ok ? "bien" : nivel, ok ? bien : mal);

function variables(): void {
  console.log("\nVariables");
  const v = (k: string) => (process.env[k] ?? "").trim();
  comprobar(!v("TRAYECTA_DEMO"), "Sin modo de presentación", "TRAYECTA_DEMO está puesta: quítala. En producción no tiene efecto, pero no debe viajar");
  comprobar(/^https:\/\/[^/]+$/.test(v("APP_URL")) && !/localhost|127\.0\.0\.1/.test(v("APP_URL")), "APP_URL es pública", "APP_URL debe ser https, sin «/» al final y no localhost");
  comprobar(/-pooler\./.test(v("DATABASE_URL")) && !baseEsLocal(v("DATABASE_URL")), "DATABASE_URL usa el pooler de Neon", "DATABASE_URL debe ser la de Neon con «-pooler»");
  comprobar(/^https:\/\//.test(v("NEON_AUTH_BASE_URL")), "Neon Auth configurado", "Falta NEON_AUTH_BASE_URL");
  comprobar(v("NEON_AUTH_COOKIE_SECRET").length >= 32 && !/solo-para|no-es-secreto/.test(v("NEON_AUTH_COOKIE_SECRET")), "Secreto de cookies propio", "NEON_AUTH_COOKIE_SECRET falta, es corto o es el de pruebas");
  const almacen = ["AWS_ENDPOINT_URL_S3", "AWS_REGION", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "EVIDENCIAS_BUCKET"].filter((k) => !v(k));
  comprobar(!almacen.length, "Almacenamiento de soportes completo", `Sin ${almacen.join(", ")} no se pueden subir soportes`);
  const politica = ["RESPONSABLE_DATOS", "CONTACTO_DATOS"].filter((k) => !v(k));
  comprobar(!politica.length, "La política nombra responsable y contacto", `Falta ${politica.join(" y ")}: la política de datos queda incompleta`);
  comprobar(Boolean(v("TRAYECTA_IA")), "Asistente con modelo", "Sin TRAYECTA_IA el asistente responde solo con sus reglas. Es opcional", "aviso");
  comprobar(Boolean(v("TRAYECTA_EXTENSION_URL")), "Extensión publicada", "Sin TRAYECTA_EXTENSION_URL se ofrece solo el botón. Es opcional", "aviso");
}

async function base(): Promise<void> {
  console.log("\nBase de datos");
  const url = process.env.DATABASE_URL;
  if (!url) return di("FALLA", "Sin DATABASE_URL no se puede revisar");
  const pool = crearPool(url);
  try {
    const cliente = await pool.connect();
    try {
      // La base misma impide escribir durante la revisión.
      await cliente.query("begin transaction read only");
      const uno = async (sql: string, datos: unknown[] = []) => Number((await cliente.query<{ n: string }>(sql, datos)).rows[0]?.n ?? 0);
      const entradas = (JSON.parse(readFileSync("drizzle/migrations/meta/_journal.json", "utf8")) as { entries: { tag: string; when: number }[] }).entries;
      const hayControl = await uno("select count(*) n from information_schema.tables where table_schema = 'drizzle' and table_name = '__drizzle_migrations'");
      const ultima = hayControl ? await uno("select coalesce(max(created_at), 0) n from drizzle.__drizzle_migrations") : 0;
      const faltan = entradas.filter((e) => e.when > ultima).map((e) => e.tag);
      comprobar(!faltan.length, "Migraciones al día", `Faltan migraciones: ${faltan.join(", ")}`);
      comprobar((await uno(`select count(*) n from neon_auth."user" where id = $1 or email like '%@ejemplo.test'`, [SESION_DEMO.usuarioId])) === 0, "Sin cuentas ficticias", "Hay cuentas de la presentación en esta base");
      const tabla = await uno("select count(*) n from information_schema.tables where table_schema = 'public' and table_name = 'administrador'");
      const nombrados = tabla ? await uno("select count(*) n from administrador") : 0;
      const rol = await uno("select count(*) n from information_schema.columns where table_schema = 'neon_auth' and table_name = 'user' and column_name = 'role'");
      comprobar(nombrados > 0 || (rol > 0 && (await uno(`select count(*) n from neon_auth."user" where role ~ '(^|,) *admin *(,|$)'`)) > 0), "Hay al menos un administrador", "Aún no hay administrador: pon el primero desde la base (docs/publicar.md)", "aviso");
      await cliente.query("rollback");
    } finally {
      cliente.release();
    }
  } catch (error) {
    // El mensaje de `pg` puede llevar el servidor: solo se dice el código.
    di("FALLA", `No se pudo leer la base (${(error as { code?: string }).code ?? "sin conexión"})`);
  } finally {
    await pool.end();
  }
}

async function publicado(origen: string): Promise<void> {
  console.log(`\nLo publicado en ${origen}`);
  const pedir = (ruta: string, opciones: RequestInit = {}) => fetch(`${origen}${ruta}`, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...opciones });
  try {
    const portada = await pedir("/");
    comprobar(portada.status === 200, "La portada abre", `La portada responde ${portada.status}`);
    for (const ruta of ["/inicio", "/registros", "/perfil", "/seguimiento", "/portada"]) {
      const r = await pedir(ruta);
      const destino = r.headers.get("location") ?? "";
      comprobar(r.status >= 300 && r.status < 400 && destino.includes("/acceso"), `${ruta} pide iniciar sesión`, `${ruta} respondió ${r.status} sin sesión`);
    }
    comprobar((await pedir("/api/almacen-local/x", { method: "PUT", body: "x" })).status !== 200, "El almacén de la presentación no existe", "El almacén de la presentación está abierto");
    comprobar((await pedir("/manual-de-uso.pdf")).status === 200, "El manual abre", "El manual no abre");
    const privacidad = await (await pedir("/privacidad")).text();
    comprobar(!privacidad.includes("pendiente de publicar"), "La política muestra el contacto", "La política dice «pendiente de publicar»: carga CONTACTO_DATOS y vuelve a desplegar");
  } catch {
    di("FALLA", "No responde");
  }
}

const leido = cargarEnv({ path: archivo, quiet: true, override: true });
if (leido.error) {
  console.error(`No encuentro ${archivo}. Copia .env.example con ese nombre y pon ahí los valores de producción. Git no lo sube.`);
  process.exit(1);
}
variables();
await base();
if (direccion) await publicado(new URL(direccion).origin);
console.log(fallas ? `\n${fallas} ${fallas === 1 ? "cosa impide" : "cosas impiden"} publicar.` : `\nLista para publicar${avisos ? `, con ${avisos} ${avisos === 1 ? "aviso" : "avisos"}` : ""}.`);
process.exitCode = fallas ? 1 : 0;
