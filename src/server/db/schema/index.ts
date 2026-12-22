import "@/server/solo-servidor";

/**
 * Punto único de entrada del esquema de datos que gestionamos.
 *
 * `drizzle.config.ts` apunta a ESTA CARPETA. Todo lo que se exporte aquí entra
 * en las migraciones generadas, y todo lo que se exporte aquí debe vivir en el
 * esquema `public`.
 *
 * IMPORTANTE: `neon_auth` lo crea y lo mantiene Managed Better Auth. Su
 * declaración vive en `src/server/db/neon-auth.ts`, a propósito FUERA de esta
 * carpeta. Verificado en la Etapa 1.1: si se declara aquí dentro,
 * `drizzle-kit generate` emite `CREATE SCHEMA "neon_auth"` y
 * `CREATE TABLE "neon_auth"."user"` incluso con `schemaFilter: ['public']`, y
 * aplicar eso contra una rama con auth habilitado rompe la identidad.
 * Declarado fuera, las claves foráneas hacia `neon_auth.user(id)` sí se
 * generan, que es justo lo que queremos.
 *
 * Tablas de dominio por etapa:
 *  - Etapa 1.3: investigador (perfil; su id es el id del usuario de auth)
 *  - Etapa 1.4: publicaciones e investigaciones
 *  - Entrega 2: formación, proyectos, contribuciones y experiencia
 *  - Entrega 3: recordatorios y evidencias
 *  - Entrega 4: límite de escrituras por cuenta y autorizaciones de tratamiento de datos
 *  - Entrega 5: productos del catálogo genérico
 *  - Portada: destacado (fotos y artículos que publica un administrador; es público)
 *  - Administradores: administrador (el primero, desde la base; los demás, desde la app)
 *  - Grupos: grupo (lo público de GrupLAC, sin nombres de personas)
 */

export * from "./investigador";
export * from "./publicacion";
export * from "./producto";
export * from "./formacion";
export * from "./experiencia";
export * from "./proyecto";
export * from "./idioma";
export * from "./recordatorio";
export * from "./evidencia";
export * from "./limite-escritura";
export * from "./autorizacion";
export * from "./administrador";
export * from "./destacado";
export * from "./grupo";
