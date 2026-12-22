# Estado del proyecto — Asesor CvLAC

Documento de contexto para retomar el desarrollo del Backend en una sesión
nueva. Resume lo construido, las decisiones tomadas con su razón, los hallazgos
que corrigieron suposiciones equivocadas, y lo que sigue.

**Última actualización:** 2026-12-22
**Rama de trabajo:** `feature/trayecta`
**Responsables:** A · Frontend y B · Backend

---

## 1. El proyecto

Aplicación web para que investigadores colombianos organicen su trayectoria
académica, científica y profesional **antes** de ingresarla manualmente a CvLAC.
No automatiza la publicación en CvLAC: prepara y ordena los registros, señala
qué información falta, y permite marcar lo ya reportado.

Repositorio: `https://github.com/JuanDavidVM/asesor-cvlac`

### Pila tecnológica

| Capa | Elección |
|---|---|
| Aplicación | Next.js 16.4.6 (App Router, Turbopack), React 19 |
| Lenguaje | TypeScript 5.9, modo estricto con `noUncheckedIndexedAccess` |
| Base de datos | PostgreSQL 17 en Neon |
| Driver | `pg` (node-postgres) 8.23 |
| ORM | Drizzle 0.45.4 + drizzle-kit 0.31.11 |
| Identidad | Neon Managed Better Auth vía `@neon/auth` 0.8.2 |
| Validación | Zod 4.6 |
| Pruebas | Vitest 5.1 |

### Entregas

- **Entrega 1:** cuenta, perfil y publicaciones (cerrada)
- **Entrega 2:** formación académica y complementaria, experiencia, proyectos,
  aportes e idiomas (backend en Neon; pantallas en revisión)
- **Entrega 3** (en curso): recordatorios, evidencias y aviso por correo

---

## 2. Estado por etapa

| Etapa | Alcance | Estado |
|---|---|---|
| 0 | Base Next.js, documentación, backlog, ADR-0001 | Completada (previa) |
| **1.1** | Infraestructura: PostgreSQL, Drizzle, entorno, migraciones | **Completada y verificada** |
| **1.2** | Registro, verificación, acceso, cierre, recuperación, rutas privadas | **Completada** |
| **1.3** | Perfil del investigador | **Completada** |
| **1.4** | Publicaciones e investigaciones (HU-02) | **Completada** |
| **1.5** | Checklist de publicaciones (HU-10) | **Completada** |
| **1.6** | Seguridad y pruebas, incluido aislamiento entre dos cuentas | **Completada** |
| **2.1–2.4** | Formación, experiencia, proyectos, aportes e idiomas (backend) | **Completadas** |
| **2.5** | Pantallas de la Entrega 2 | **Completada** |
| **3.1** | Recordatorios (backend) | **Completada** |
| **3.2** | Evidencias (backend) | **Completada** |
| **3.3** | Aviso por correo de recordatorios | **Completada** |
| **3.4** | Pantallas de la Entrega 3 | **Completada** |
| **4.1** | Aislamiento y cuotas | **Completada** |
| **4.2** | Despliegue en Vercel | **Completada** |
| **4.3** | Respaldos y recuperación | **Completada** |
| **4.4** | Correo de identidad por SMTP de Brevo | **Completada** |
| **4.5** | CORS del bucket de evidencias | **Completada** |
| **4.6** | Tratamiento de datos personales (Ley 1581) | **Completada** |
| **4.7** | Guía del piloto | **Completada** |
| **Mejora** | Calendario de recordatorios y «Añadir a mi calendario» | **Completada** |
| **5.0** | Referencia de los formularios de CvLAC que faltan | **Completada** |
| **5.1** | Catálogo de productos y evento científico | **Completada** |
| **5.2** | Resto de la producción bibliográfica | **Completada** |
| **Mejora** | Exportar el evento científico para el bot de carga a CvLAC | **Completada** |
| **5.3** | Actividades de formación y como evaluador | **Completada** |
| **5.4** | Circulación de conocimiento y divulgación pública de la ciencia | **Completada** |
| **5.5** | Producción técnica y tecnológica | **Completada** |
| **5.6** | Apropiación social del conocimiento | **Completada** |
| **5.7** | Investigación + creación, estancia posdoctoral, demás trabajos y reconocimientos | **Completada** |
| **Mejora** | Exportar el desarrollo web para el bot de carga | **Completada** |
| **Mejora** | Quitar de `publicacion` las columnas del evento | **Completada** |

**Verificación actual:** en [pruebas.md](pruebas.md).

El 2026-12-01 Juan confirmó que probó sin problemas el restablecimiento de
contraseña y el perfil con una sesión real.

---

### 2026-12-22: interfaz Trayecta sobre este backend (`feature/trayecta`)

Las pantallas nuevas leen y escriben en las tablas de este documento
([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)). Reemplazan a las de las
entregas 1 a 5, que redirigen a su lugar de hoy. Los datos existentes sirven tal
como están.

| Se añadió | Dónde se explica |
|---|---|
| Bot de CvLAC como botón y como extensión, con el mismo código | [Llevar a CvLAC](asistente-cvlac.md) |
| Grupos y semilleros de Unicamacho, al día desde GrupLAC | [ADR-0011](adr/0011-grupos-desde-gruplac.md) |
| Camino a Junior, Asociado y Sénior, con requisitos oficiales | [ADR-0011](adr/0011-grupos-desde-gruplac.md) |
| Seguimiento para quien administra, con permiso de cada persona | [ADR-0010](adr/0010-seguimiento-con-permiso.md) |
| Recordatorios a Google, Outlook y Apple; edición, nota y aviso en la agenda | [Manual](manual-de-uso.md#8-recordatorios-y-calendario) |
| Manual de uso, también en PDF | [Manual](manual-de-uso.md) |

**Pendiente**

- Aprobar y aplicar `0019` a `0022`, y publicar ([paso a paso](publicar.md)).
- Poner al primer administrador y revisar el texto nuevo de `/privacidad`.
- Probar el bot en el CvLAC real: hasta ahora solo contra una copia simulada.
- Publicar la extensión en la tienda de Chrome (exige cuenta de desarrollador).
- Asignar grupo a cinco semilleros: AthenIA, SETIAS, SIAP, IDEAS y SEMOSIMA.

## 3. Entorno

### Neon

| Dato | Valor |
|---|---|
| Proyecto | `asesor-cvlac` — ID `mute-term-71911477` |
| Rama por defecto | `main` — ID `br-raspy-salad-bb4td0e2` |
| Base de datos | `neondb`, rol `neondb_owner` |
| Región | `aws-us-east-1` |
| PostgreSQL | 17 |

Región elegida por ruta de red desde Colombia y por coincidir con la región por
defecto de Vercel, para que la aplicación quede cerca de la base de datos.

Desde el 2026-12-16 el desarrollo usa la rama `revision` y `main` es
producción. **Cada rama de Neon recibe su propio entorno de identidad aislado**,
con su propia `NEON_AUTH_BASE_URL`; ver [operacion.md](operacion.md#rama-de-revisión).

### Identidad: configuración aplicada

| Ajuste | Valor |
|---|---|
| Email y contraseña | Habilitado, registro abierto |
| Proveedores OAuth | Ninguno. Google venía activo por defecto y se retiró: el backlog no lo pide |
| Verificación de correo | **Obligatoria, por código OTP** |
| Inicio automático tras verificar | Sí |
| Revocar sesiones al restablecer contraseña | Sí |
| `allow_localhost` | `false` en `main` (2026-12-16); `true` en `revision` |
| `trusted_origins` | `https://asesor-cvlac.vercel.app` (2026-12-16) |

El proveedor de correo compartido de Neon (`auth@mail.myneon.app`) **no admite
enlaces de verificación, solo códigos**. Esto condicionó el diseño: hay que usar
los endpoints de OTP, no los del flujo por enlace. Para enlaces con dominio
propio hacía falta SMTP propio: desde el 2026-12-16 se envía por el SMTP de
Brevo (etapa 4.4), aunque se siguen usando códigos.

El plugin de organizaciones viene activo por defecto y crea `organization`,
`member` e `invitation` en `neon_auth`. No está en el alcance de las entregas 1
y 2; se deja porque no interfiere.

### Variables de entorno

Definidas en `.env.local`, que está en `.gitignore`. Referencia completa en
`.env.example`.

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión. En Neon, endpoint con `-pooler` |
| `TEST_DATABASE_URL` | No | Base de las pruebas de integración. **Distinta** de la anterior: las pruebas borran datos. Si falta, las de integración se omiten |
| `NEON_AUTH_BASE_URL` | Desde 1.2 | URL del servicio de identidad de la rama |
| `NEON_AUTH_COOKIE_SECRET` | Desde 1.2 | Firma de cookies. Mínimo 32 caracteres, distinto por entorno |
| `APP_URL` | No | URL pública, para redirecciones. Por defecto `http://localhost:3000` |

El esquema de `src/server/env.ts` valida al primer acceso y falla con el
**nombre** de la variable inválida, nunca con su valor.

### Entorno de la máquina de Juan

Windows con PowerShell, repositorio en `C:\Users\.PC\asesor-cvlac`, Node 22.

### Sesiones de Claude en la máquina de Juan

Desde el 2026-12-01 se trabaja directamente en el repositorio local: hay ruta de
red a Neon y no hacen falta parches. Las migraciones a Neon se aplican solo con
aprobación de Juan sobre el SQL. Las pruebas de integración necesitan un
PostgreSQL local y `TEST_DATABASE_URL`.

---

## 4. Decisiones arquitectónicas

Las tres primeras están registradas en
`docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md`, aprobadas por Juan.

### 4.1 Driver `pg`, un solo camino de código

Se descartó `@neondatabase/serverless`. Razones:

- `neon-http` **no soporta transacciones**, y las necesitamos para comprobar
  propiedad y escribir de forma atómica en la misma operación.
- `pg` corre igual contra PostgreSQL local y contra Neon, así que las pruebas de
  integración y las pruebas obligatorias de aislamiento se ejecutan contra una
  base real sin depender de credenciales de Neon.
- Se descartó también la opción de dos drivers conmutables: duplica rutas de
  código y deja una sin probar.

Consecuencia aceptada: la aplicación queda en el runtime de Node, no en edge.

Los parámetros `sslmode` y `channel_binding` se **retiran** de la cadena antes
de pasarla a `pg`: `pg-connection-string` trata hoy `require` como
`verify-full`, pero avisa de que en pg 9 adoptará la semántica de libpq, más
débil. TLS queda decidido en un único lugar, `requiereTls`, con
`rejectUnauthorized: true` para todo host remoto.

### 4.2 `neon_auth` fuera de las migraciones

Nuestras migraciones solo gestionan el esquema `public`. `neon_auth` lo crea y
mantiene Managed Better Auth.

**`schemaFilter: ['public']` no basta por sí solo.** La regla es de **ubicación
de archivo**:

- `src/server/db/schema/` — solo tablas de `public`. Es lo que lee `drizzle-kit`.
- `src/server/db/neon-auth.ts` — declaración de `neon_auth.user`, a propósito
  **fuera** de esa carpeta.

Declarada fuera, drizzle-kit sigue generando las claves foráneas hacia
`neon_auth.user(id)` pero ya no emite DDL contra el esquema gestionado.

### 4.3 Puerto de sesión

Las operaciones de negocio **no llaman al SDK de identidad directamente**:
obtienen el identificador del investigador a través de `src/server/auth/sesion.ts`.
Producción usa `fuenteDeSesionNeon`; las pruebas inyectan `fuenteDeSesionFija`.

Motivo: Managed Better Auth es un servicio gestionado que exige una rama de Neon
con auth habilitado, así que no se puede ejecutar en CI ni contra una base local.
Sin este puerto, las pruebas obligatorias de aislamiento entre dos cuentas
quedarían bloqueadas. Las reglas de propiedad viven en la capa de consultas, que
es exactamente lo que esas pruebas deben demostrar.

### 4.4 Middleware solo como capa adicional

`src/proxy.ts` usa `auth.middleware()` de `@neon/auth` desde el 2026-12-11. Se
añadió porque sin él la renovación de la cookie de sesión fallaba al dibujar una
página privada («Cookies can only be modified in a Server Action or Route
Handler»): `@neon/auth` renueva su copia de la sesión cada poco y Next no deja
escribir cookies en un Server Component. Las rutas públicas se listan una a una.

Solo ve la cookie, así que **no es la frontera de seguridad**.

La frontera real es server-side: el layout de `(privado)` más la comprobación
que cada operación hace por su cuenta. Se puede añadir el middleware más
adelante como capa adicional, **nunca como sustituto**.

### 4.5 Política de contraseñas

10 a 128 caracteres, **sin** exigir mayúsculas, números ni símbolos. Es la
recomendación del NIST SP 800-63B: las reglas de composición empujan a
contraseñas predecibles mientras que la longitud aporta más entropía real.

Al **iniciar sesión** la contraseña solo se valida como no vacía: una cuenta
creada con una política anterior debe poder entrar.

---

## 5. Hallazgos verificados contra la realidad

Esta sección es la más valiosa del documento. Cada punto es una suposición que
resultó falsa y se corrigió con evidencia, no con razonamiento.

### 5.1 `schemaFilter` no protege el esquema gestionado

Con `neon_auth.user` declarada dentro de `schema/`, `drizzle-kit generate` emitió

```sql
CREATE SCHEMA "neon_auth";
CREATE TABLE "neon_auth"."user" (...);
```

a pesar del filtro. Aplicar eso contra una rama con auth habilitado rompe la
identidad. Se detectó con una tabla desechable antes de que afectara a la 1.3.

### 5.2 Las columnas de `neon_auth.user` son camelCase

Verificado contra la rama real. **No** son snake_case:

| Columna | Tipo | Nulo |
|---|---|---|
| `id` | uuid | no, `gen_random_uuid()` |
| `name` | text | **no** |
| `email` | text | no |
| `"emailVerified"` | boolean | no |
| `image` | text | sí |
| `"createdAt"` | timestamptz | no |
| `"updatedAt"` | timestamptz | no |
| `role`, `banned`, `"banReason"`, `"banExpires"` | — | sí |

Como `drizzle.config.ts` fija `casing: "snake_case"`, los nombres van explícitos
en `neon-auth.ts`. Sin eso, Drizzle generaría `email_verified` y las consultas
fallarían **en ejecución, no en compilación**.

### 5.3 Neon normaliza los errores al vocabulario de Supabase Auth

**No** devuelve los códigos de Better Auth. Usa `snake_case` minúsculo, el de
`@supabase/auth-js` (dependencia de `@neon/auth`). Lista completa en
`node_modules/@supabase/auth-js/dist/module/lib/error-codes.d.ts`.

Observado contra la rama real:

| Situación | Código | Estado |
|---|---|---|
| Inicio con cuenta inexistente | `invalid_credentials` | 401 |
| Registro con correo mal formado | `email_address_invalid` | 400 |
| Registro con contraseña corta | `weak_password` | 400 |
| Verificación con código inválido | `validation_failed` | 400 |
| Inicio sin verificar el correo | `email_not_confirmed` | **422** |

Tres consecuencias:

1. La primera tabla de traducción estaba **equivocada por completo**. Lo que
   evitó errores 500 en cada fallo fue el **respaldo por estado HTTP**. Hay una
   prueba con un comentario explícito de no quitarlo.
2. La cuenta inexistente responde `invalid_credentials`, no `user_not_found`: el
   servicio **ya evita la enumeración de cuentas** por su cuenta. Nuestras
   medidas quedan como refuerzo, no como única barrera.
3. `validation_failed` es genérico y es lo que llega por un OTP inválido, así que
   no se puede decidir solo por el código. `aErrorApp` recibe un **contexto de
   operación** (`registro`, `acceso`, `verificacion`, `restablecimiento`,
   `generico`) para desambiguarlo. Sin eso, un error de registro pintaría "el
   código no es válido" junto a un input que no existe.

El código manda sobre el estado: `email_not_confirmed` con estado 422 produce
`NO_AUTENTICADO`, no `VALIDACION`. Hay una prueba de esa precedencia, porque si
el estado mandara, intentar entrar sin verificar pintaría un error de formulario
en lugar de llevar a la pantalla del código.

### 5.4 `auth.emailOtp` no tiene tipos en `@neon/auth` 0.8.2

El servidor monta esos endpoints (verificado en `API_ENDPOINTS` del paquete) pero
el tipo de cliente resuelve `auth.emailOtp` como `unknown`. Es un hueco en los
tipos, no un endpoint ausente. Y son obligatorios, porque el proveedor de correo
compartido no admite enlaces.

El hueco está confinado en `src/server/auth/email-otp.ts`: interfaz mínima más
comprobación en ejecución de que los métodos existen. Las formas de los cuerpos
salen del código de `better-auth` 1.7.28, la dependencia real:

```
send-verification-otp   { email, type }
verify-email            { email, otp }
reset-password          { email, otp, password }
```

### 5.5 Falla cerrada, comprobado

Con el servicio de identidad deliberadamente inalcanzable:

```
GET /panel  →  307  →  /acceso
GET /       →  200
[auth] no se pudo leer la sesión: NETWORK_DNS
```

Si Neon no responde, la petición se trata como **no autenticada** en lugar de
concederse. El registro aparece dos veces porque layout y página comprueban cada
uno por su cuenta.

### 5.6 La longitud del código OTP no está en el paquete

La decide Neon del lado servidor. Los códigos observados son de 6 dígitos, pero
la validación acepta un rango de 4 a 10 a propósito: fijar 6 sería una suposición
que rompería en silencio si Neon la cambia.

### 5.7 `server-only` rompe scripts y pruebas

`server-only` de React lanza un error en cualquier entorno que no sea React
Server Components, así que rompería `drizzle-kit`, los scripts de migración y
Vitest. Por eso hay dos guardas:

- `src/server/solo-servidor.ts` — comprobación de `window`, funciona en Node.
  La usan `env.ts`, `connection.ts` y `sesion.ts`.
- `server-only` real — solo en `db/client.ts`, `auth/instancia.ts`,
  `auth/fuente-neon.ts`, `auth/guardia.ts` y `auth/email-otp.ts`, que únicamente
  importa la aplicación.

Verificado: importar `db/client.ts` desde un componente de cliente rompe el build
con código 1 y el mensaje `'server-only' cannot be imported from a Client
Component module`.

### 5.8 Las carpetas con guion bajo no se compilan

`src/app/_prueba-guarda/` no apareció en el build: Next.js trata las carpetas con
`_` como privadas y las excluye del enrutado. Útil saberlo al intentar probar algo.

---

## 6. Mapa del código

> Es el de la Entrega 1. El de hoy está en [arquitectura.md](arquitectura.md#3-estructura-del-código).

```
src/
  app/
    (privado)/              grupo de rutas: no aparece en la URL
      layout.tsx            frontera de seguridad: exige sesión verificada
      panel/page.tsx        recurso privado mínimo (marcador, Frontend lo reemplaza)
    api/auth/[...path]/
      route.ts              proxy HTTP de Managed Better Auth, init perezosa
  features/
    auth/
      acciones.ts           8 Server Actions: ES el contrato con Frontend
      validaciones.ts       esquemas Zod
      analizar.ts           valida y agrupa errores por campo
    perfil/
      acciones.ts           2 Server Actions: contrato con Frontend
      operaciones.ts        validación y conexión con los casos de uso
      casos-de-uso.ts       leer y guardar, por { db, usuarioId }
      validaciones.ts       esquema Zod
      limites.ts            longitudes máximas
    publicaciones/
      acciones.ts           6 Server Actions: contrato con Frontend
      operaciones.ts        validación y conexión con los casos de uso
      casos-de-uso.ts       CRUD y marca, filtrados siempre por propietario
      checklist.ts          reglas versionadas y estados
      validaciones.ts       esquema Zod por tipo
      tipos.ts              tipos y longitudes máximas
    comun/texto.ts          campos de texto compartidos
  server/
    solo-servidor.ts        guarda de módulo compatible con Node
    operacion.ts            envoltura de operaciones privadas: sesión y errores
    env.ts                  validación de entorno, falla con el nombre
    auth/
      instancia.ts          createNeonAuth, singleton
      sesion.ts             PUERTO DE SESIÓN
      fuente-neon.ts        implementación de producción
      guardia.ts            exigirSesionEnRuta para Server Components
      errores.ts            traducción de códigos reales a la taxonomía
      email-otp.ts          puerto tipado del hueco de tipos
    db/
      connection.ts         fábricas sin estado, usables en scripts y pruebas
      client.ts             singleton de la aplicación
      errores.ts            lectura de errores de PostgreSQL
      migrate.ts            ejecutor de migraciones
      neon-auth.ts          declaración de neon_auth.user (FUERA de schema/)
      schema/               solo tablas de public: investigador, publicacion
    errors/index.ts         taxonomía y forma única de respuesta

scripts/
  verificar-db.ts            salud de la base: conexión, DDL, neon_auth, migraciones
  preparar-neon-auth-local.ts  emula neon_auth.user en local
  verificar-auth.ts          ejercita los flujos reales contra Neon

drizzle/migrations/          0000 perfil, 0001 publicacion, 0002 reportado_en,
                             0003 campos de CvLAC, 0004 quita paginas y numero,
                             0005 perfil ampliado y líneas de investigación,
                             0006 detalle de productos, 0007 quita autores
```

### Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest. Sin `TEST_DATABASE_URL` omite las de integración |
| `npm run db:verify` | Conexión, permisos DDL, estado de `neon_auth`, migraciones aplicadas |
| `npm run db:generate` | Genera SQL de migración |
| `npm run db:migrate` | Aplica migraciones pendientes. Idempotente |
| `npm run db:check` | Revisa migraciones corruptas o en conflicto |
| `npm run db:auth-local` | Solo local: emula `neon_auth.user`. `-- --test` para la base de pruebas |
| `npm run auth:verificar` | Flujos reales de identidad. Subcomandos: `codigos`, `registrar`, `verificar`, `entrar`, `restablecer-pedir`, `restablecer` |

---

## 7. Contrato con Frontend

Documentado en `docs/contratos-identidad.md`. Resumen:

Toda operación devuelve `{ ok: true, datos }` o
`{ ok: false, codigo, mensaje, errores }`, con `errores` indexado por **nombre de
campo del formulario**. `mensaje` ya viene en español y apto para mostrar.
Ninguna operación redirige: la navegación es del Frontend.

Códigos: `VALIDACION` 422, `NO_AUTENTICADO` 401, `SIN_PERMISO` 403,
`NO_ENCONTRADO` 404, `CONFLICTO` 409, `ERROR_INTERNO` 500/503.

Operaciones disponibles: `registrar`, `verificarCorreo`,
`reenviarCodigoVerificacion`, `iniciarSesion`, `cerrarSesion`,
`solicitarRestablecimiento`, `restablecerContrasena`, `sesionActual`.

Rutas que el Frontend debe implementar, porque el guardia redirige a ellas:
`/acceso` y `/verificar-correo?correo=...`.

### Reglas que el Frontend no debe romper

- **No enviar el identificador del propietario** en formularios ni en la URL. El
  servidor lo saca de la sesión y solo de ahí.
- **No tratar el layout como única protección.** Protege lo que se pinta, no una
  Server Action invocada directamente. Cada operación comprueba por su cuenta;
  eso es deliberado.
- **No mostrar el mensaje técnico de un error.** El detalle se queda en los
  registros del servidor.
- `solicitarRestablecimiento` **siempre** devuelve éxito, exista la cuenta o no.
  La pantalla debe decir "si ese correo está registrado, te llegará un código",
  nunca "no encontramos esa cuenta".
- Al fallar el inicio de sesión, el mensaje es el mismo si el correo no existe o
  si la contraseña está mal. No conviene matizarlo.

---

## 8. Reglas de trabajo

Del prompt maestro y de ADR-0001:

- Trunk-Based Development: `main` como rama principal, ramas cortas
  `feature/*`, Pull Requests, Conventional Commits, CI en verde.
- Trabajar por etapas. No desarrollar la Entrega 2 antes de cerrar la 1.
- No declarar funcionalidades terminadas sin evidencia real de ejecución.
- No ocultar errores de compilación ni pruebas fallidas.
- Solicitar aprobación antes de cambios estructurales o decisiones
  arquitectónicas no contempladas.
- Toda operación privada comprueba sesión **y** propiedad del recurso.
- Las migraciones van versionadas. Revisar el SQL generado antes de aplicarlo: solo
  se admite `REFERENCES "neon_auth"."user"` en `investigador`. Con DDL sobre
  `neon_auth`, **no aplicarlo**.
- Nada de secretos en el repositorio.
- Presentar informe al cerrar cada etapa, con el formato de la sección 27 del
  prompt maestro.

**Trampa de PowerShell:** nunca escribir marcadores con `<...>` en los comandos.
`<` es el operador de redirección y la orden falla con "El operador '<' está
reservado para uso futuro" antes de llegar al script.

---

## 9. Etapas 1.3 y 1.4, y lo que sigue

**1.3 Perfil.** Tabla `public.investigador`; contrato en
[contratos-perfil.md](contratos-perfil.md). Migración `0000_perfil_investigador`
aplicada en la rama `main` de Neon el 2026-12-01.

**1.4 Publicaciones.** Decisiones de Juan (2026-12-01): cinco tipos (artículo,
libro, capítulo, ponencia e investigación), mínimo obligatorio al guardar y una
sola tabla `publicacion` que apunta a `investigador(id)`. Contrato en
[contratos-publicaciones.md](contratos-publicaciones.md). Crear una publicación
asegura la fila de `investigador` en la misma transacción. Migración
`0001_publicacion` aplicada en la rama `main` de Neon el 2026-12-07.

**Ajuste a CvLAC real (2026-12-11).** Juan aportó capturas de los
formularios de CvLAC; lo verificado está en
[referencia-cvlac.md](referencia-cvlac.md). Decisión de Juan: el modelo que
sigue es el de `main`; la rama `feature/trayecta` es referencia del Frontend y
se adaptará después. Cambios: páginas inicial y final, tipo de artículo,
disciplinas, medio de publicación del libro, el evento con fechas, rol e
institución, y el informe de investigación ya no exige institución. El
checklist distingue lo obligatorio en CvLAC de lo recomendado. Las migraciones
0003 y 0004 se aplicaron en la rama `main` de Neon con la tabla vacía, antes de
fusionar la rama `feature/publicaciones-cvlac`: hasta esa fusión, el código de
`main` no funciona contra Neon.

**Perfil ampliado (2026-12-11).** Con las capturas de datos generales: nombre en
citaciones, áreas de conocimiento en orden, redes académicas e identificadores
de autor (tabla `enlace_academico`, ORCID con dígito de control) y líneas de
investigación (tabla `linea_investigacion`, CRUD propio). No se guarda la
identificación personal de CvLAC.

**Detalle de productos (2026-12-11).** Con capturas de los pasos posteriores al
guardado: `coautores` (lista que sustituye al texto `autores`),
`palabrasClave`, `areasConocimiento` y `reconocimientos` por publicación, y la
operación `listarPalabrasClave`. Checklist versión 3. Migraciones 0006 y 0007
aplicadas en la rama `main` de Neon el 2026-12-11, con la tabla vacía; hasta
fusionar `feature/productos-detalle-cvlac`, `main` no funciona contra Neon.

**Pantallas de la Entrega 1 (2026-12-11).** Acceso, registro, verificación,
recuperación, inicio, publicaciones y perfil sobre el backend de `main`, con el
aspecto de la maqueta. Detalle en [pantallas-entrega1.md](pantallas-entrega1.md).

**Recuperación de contraseña (2026-12-11).** Juan encontró que el código de
recuperación fallaba: React reutilizaba el campo del correo como campo del código
y el código terminaba en el campo de la contraseña, cuyo mínimo de 10 caracteres
parecía un requisito del código. Ahora va en tres pasos con `key` por paso y la
operación `comprobarCodigoRestablecimiento`. En la misma revisión: `src/proxy.ts`
(ver 4.4) y `logging.serverFunctions: false` en `next.config.ts`, porque Next
registraba en la terminal los argumentos de las acciones, contraseñas incluidas.
Además, `iniciarSesion` toma la sesión de la respuesta del inicio
(`sesionDeInicio`) en vez de releer las cookies, que dentro de una acción son las
de la petición entrante: tras cambiar la contraseña mostraba «servicio no
disponible» aunque ya había entrado. Juan probó el flujo completo y el
aislamiento entre dos cuentas en pantalla.

**Entrega 2 (desde 2026-12-11).** Decisiones de Juan: HU-06 sigue a CvLAC (un
texto de aportes de hasta 4000 caracteres, no una lista clasificada); entran
formación complementaria e idiomas, que no estaban en el backlog; las listas de
CvLAC que no se han visto completas van como texto libre. Etapas: 2.1 formación,
2.2 experiencia, 2.3 proyectos, 2.4 aportes e idiomas, 2.5 pantallas. El motor
del checklist pasó a `features/comun/checklist.ts` y lo comparten todas las
categorías. Contratos en [contratos-entrega2.md](contratos-entrega2.md).

**2.1 Formación:** tabla `formacion` (migración `0008_formacion`, aplicada en la
rama `main` de Neon el 2026-12-11).

**2.2 Experiencia profesional:** tabla `experiencia` (migración
`0009_experiencia`, aplicada en la rama `main` de Neon el 2026-12-11). Una experiencia actual no admite fecha
de finalización, ni en la validación ni en la base.

**2.3 Proyectos:** tabla `proyecto` con la institución principal (migración
`0010_proyecto`, aplicada en la rama `main` de Neon el 2026-12-11). El fin previsto puede ser futuro; el valor
es `bigint` en pesos.

**2.4 Aportes e idiomas:** columna `investigador.aportes` y tabla `idioma`
(migración `0011_aportes_idiomas`, aplicada en la rama `main` de Neon el 2026-12-11). La unicidad de un
idioma usa una clave que calcula la aplicación (sin mayúsculas ni tildes), no
`lower()` de PostgreSQL, que depende de la configuración regional de la base.

**2.5 Pantallas:** pestaña Trayectoria con resumen y una sección por categoría,
aportes en Mi perfil y un panel de trayectoria en Inicio. El formulario, la lista
y los campos se comparten desde `src/components/registros/`. Probadas con sesión
real el 2026-12-15 y a 375 px; detalle en
[pantallas-entrega2.md](pantallas-entrega2.md). Sin migraciones.

**Entrega 4, piloto (desde 2026-12-16).** Decisiones de Juan: la app se publica
en Vercel, el correo de verificación sale por el SMTP de Brevo y se empieza por
aislamiento y cuotas. Siguen despliegue, respaldos y SMTP. Contratos en
[contratos-entrega4.md](contratos-entrega4.md).

**4.1 Aislamiento y cuotas:** un inventario automático recorre todas las
operaciones y acciones del servidor y comprueba que ninguna se salte la sesión
ni el límite. Límite de 60 escrituras por minuto y cuenta, contado en la tabla
`limite_escritura` (migración `0015_limite_escritura`, aplicada en la rama `main`
de Neon el 2026-12-16 y probada allí con una escritura real), y cupos por cuenta
al crear. Comprobado rompiendo el código a propósito
en 14 puntos: las pruebas fallan en todos.

**4.2 Despliegue:** proyecto `asesor-cvlac` en Vercel, conectado al repositorio
el 2026-12-16; producción en `https://asesor-cvlac.vercel.app`. Variables no
secretas cargadas; las credenciales las cargó Juan. Origen registrado en Neon
Auth y `APP_URL` en GitHub. Probado con sesión real en producción el
2026-12-16; detalle en [operacion.md](operacion.md#despliegue-en-vercel).

**4.3 Respaldos:** decisión de Juan: copias cifradas a diario en GitHub Actions
y, cuando quiera, en su equipo (`npm run respaldo`), además de la restauración a
un momento de Neon (6 horas) y su instantánea manual antes de cada migración.
Restauración probada contra Neon en una rama temporal el 2026-12-16 y primer
respaldo diario de GitHub Actions en verde; ver
[operacion.md](operacion.md#respaldos-y-recuperación).

**4.4 Correo de identidad:** los códigos de verificación y de recuperación salen
por el SMTP de Brevo desde el 2026-12-16, con el nombre «Trayecta»; correo de
prueba recibido en la bandeja de entrada. Pendiente: remitente institucional en lugar de la dirección
personal de Gmail ([operacion.md](operacion.md#correo-de-verificación)).

**4.5 CORS del bucket:** el bucket `evidencias` admitía subidas desde cualquier
origen. Desde el 2026-12-16 la regla de la rama `main` admite solo producción y
`http://localhost:3000`, solo `PUT` y solo `content-type`; la rama `revision`
la hereda. `npm run evidencias:cors` la muestra, la cambia y la comprueba como
lo haría un navegador. Probado con un navegador en local y en producción;
detalle en [operacion.md](operacion.md#almacenamiento-de-evidencias).

**4.6 Datos personales:** decisiones de Juan: responsable el equipo del
proyecto, autorización con casilla al registrarse más una pantalla para quien
no la tenga, y copia de los datos y borrado de la cuenta desde la app. Tabla
`autorizacion_datos` (migración `0016_autorizacion_datos`), política en
`/privacidad` y «Mi cuenta y datos». Probado en la rama `revision` con una
cuenta de prueba; detalle en [operacion.md](operacion.md#datos-personales-ley-1581).
Migración aplicada en la rama `main` de Neon el 2026-12-17, con instantánea
previa, y publicada en producción ese día.

**4.7 Guía del piloto:** participantes, tareas cronometradas, cuestionario,
registro de fallos y criterios para decidir si se amplía el alcance, en
[guia-piloto.md](guia-piloto.md). El 2026-12-17 se borraron de producción las tres
cuentas de prueba de la Entrega 1: solo queda la de Juan.

**Entrega 3 (desde 2026-12-15).** Decisiones de Juan: las evidencias pertenecen
a un registro y son PDF, JPG o PNG de hasta 5 MB; los recordatorios llevan
título, fecha, nota y un registro opcional, con aviso por correo. En la rama
`main` de Neon el almacenamiento de objetos está disponible y sin buckets.
Etapas: 3.1 recordatorios, 3.2 evidencias, 3.3 aviso por correo, 3.4
pantallas. Contratos en
[contratos-entrega3.md](contratos-entrega3.md).

**3.1 Recordatorios:** tabla `recordatorio` (migración `0012_recordatorio`,
aplicada en la rama `main` de Neon el 2026-12-15). El registro ligado es una columna por categoría con clave
foránea `on delete set null`, y una restricción impide llenar más de una; que
sea del mismo propietario lo comprueba la aplicación, y la lectura solo une
registros del mismo propietario.

**3.2 Evidencias:** tabla `evidencia` (migración `0013_evidencia`, aplicada
en la rama `main` de Neon el 2026-12-15) y bucket privado `evidencias`, creado
ese día en la misma rama. El navegador sube directo al
almacenamiento con una URL firmada para ese tamaño y ese tipo; al confirmar, el
servidor compara tamaño, tipo y primeros bytes. La firma SigV4 está escrita en
`src/server/almacen/firma.ts`, sin el SDK de AWS, y se prueba con el ejemplo
publicado por AWS. Operación en [operacion.md](operacion.md).
`npm run evidencias:verificar` contra Neon el 2026-12-15: la subida firmada
funciona, una subida con otro tamaño y una firma alterada se rechazan (403), y
consultar, leer el inicio, listar, descargar con nombre y borrar funcionan. El
bucket quedó vacío.

**3.3 Aviso por correo:** decisiones de Juan: Brevo, antelación por
recordatorio (el mismo día, 1, 3 o 7 días antes) y envío diario desde GitHub
Actions. Columnas `aviso_dias` y `avisado_en` en `recordatorio` (migración
`0014_aviso_recordatorio`, aplicada en la rama `main` de Neon el 2026-12-16;
`npm run recordatorios:avisar -- --simular` contra Neon respondió sin errores). Envío en
`features/recordatorios/avisos.ts`, correo por la API de Brevo con `fetch`, sin
dependencias. Juan creó la cuenta de Brevo y configuró los secretos de GitHub
el 2026-12-16 ([operacion.md](operacion.md)).

**3.4 Pantallas:** pestañas Evidencias y Recordatorios, panel de evidencias y
recordatorios bajo el formulario de cada registro y «Próximos plazos» en Inicio.
El navegador sube directo al bucket con la URL firmada. Probadas con sesión real
el 2026-12-16 y a 375 px; detalle en
[pantallas-entrega3.md](pantallas-entrega3.md). Sin migraciones.

**Entrega 1 cerrada (2026-12-11).** Backend, pantallas y pruebas en `main`. Juan
probó con sesión real el registro, la verificación, la recuperación, las
publicaciones con su checklist y la marca de reportado, y el aislamiento entre
dos cuentas en pantalla.

**1.5 Checklist.** Estados pendiente, preparado y reportado, calculados al leer
con reglas de `src/features/publicaciones/checklist.ts`. Marca manual
`reportado_en` en la migración `0002_publicacion_reportada`, aplicada en la rama
`main` de Neon el 2026-12-07. Las reglas son una primera versión: conviene contrastarlas con los
formularios de CvLAC.

**1.6 Seguridad.** Controles y pruebas en [seguridad.md](seguridad.md). La CI
ejecuta las pruebas de integración contra `postgres:17`. Los errores inesperados
se registran sin los valores que escribió la persona.

**Para cerrar la Entrega 1:** ejecutar la CI en un PR, probar con
sesión real y que el Frontend haga el recorrido de dos cuentas en pantalla.

### Antes de cerrar la Entrega 1

- Etapa 1.6 exige pruebas con **dos cuentas ficticias**: A solo ve lo suyo, B
  solo lo suyo, A no puede modificar registros de B, B no puede borrar los de A,
  y las operaciones sin sesión se rechazan. El puerto de sesión existe
  precisamente para que esto sea ejecutable.
- `trusted_origins` registrado y `allow_localhost` desactivado en `main`
  (2026-12-16). El entorno local usa la rama `revision`.
- SMTP propio: hecho en la 4.4 (Brevo). Falta un remitente institucional.

---

## 10. Pendientes y deuda conocida

| Asunto | Detalle |
|---|---|
| `npm audit` | 4 avisos `moderate` en `esbuild`, transitivo de `drizzle-kit`, solo desarrollo. El arreglo automático baja drizzle-kit a 0.18.1, incompatible. Aceptado y documentado |
| Proxy de sesión | `src/proxy.ts` renueva la cookie. Si se añade una ruta pública, hay que listarla allí o redirigirá a `/acceso` |
| Rama de revisión en Neon | Creada el 2026-12-16 (`revision`). Su identidad acepta `localhost`; la de `main` ya no |
| Plugin de organizaciones | Activo por defecto en Neon, fuera de alcance. Sin efecto por ahora |
| Tabla de errores | Vive de evidencia observada. Si el servicio cambia de vocabulario, `npm run auth:verificar -- codigos` lo detecta |

**Entrega 5, ampliación a todo CvLAC (desde 2026-12-18).** Decisiones de Juan:
incorporar todas las categorías de CvLAC que faltan, incluido el evento
científico como en CvLAC (el evento con sus productos dentro); modelarlas con un
catálogo genérico (una tabla de productos y un catálogo en código con los campos
de cada tipo) y seguir el orden de uso en la universidad: 1) motor del catálogo
y evento científico; 2) resto de bibliográfica; 3) formación y evaluación; 4)
circulación y divulgación; 5) técnica; 6) apropiación social; 7)
investigación-creación y reconocimientos.

**5.0 Referencia:** 66 formularios más documentados en
[referencia-cvlac.md](referencia-cvlac.md) a partir de las capturas del
2026-12-10, copiando solo su estructura. Faltan las opciones de casi todas las
listas y los subformularios que CvLAC abre al guardar (entre ellos, los productos
del evento): quedan en «Lo que las capturas no muestran».

**5.1 Catálogo y evento:** tabla `producto` (migración `0017_producto_catalogo`,
aplicada en `revision` y en `main` el 2026-12-18) y catálogo en código con el
evento científico y sus tres productos; el evento deja de ser publicación.
Pestaña Producción con lista por familia, formulario y checklist generados del
catálogo, productos dentro del evento, evidencias y recordatorios ligados. 681
pruebas en verde y 11 de 11 mutaciones detectadas. Contratos en
[contratos-entrega5.md](contratos-entrega5.md).

**5.2 Resto de bibliográfica:** once tipos más en el catálogo, sin migración:
boletín, libro de creación, libro de divulgación, libro de formación, manual o
guía, otra publicación divulgativa, otro artículo, otro capítulo, traducción,
nota científica y traducción filológica. Artículo, capítulo, libro e informe de
investigación siguen en Publicaciones; «Otro libro publicado» no se incluye
porque CvLAC ya no deja crearlo. 687 pruebas en verde y 11 de 11 mutaciones
detectadas.

**5.3 Formación y evaluación (2026-12-20):** seis tipos más en el catálogo, sin
migración: trabajo dirigido o tutoría, curso de corta duración dictado y
asesoría al programa Ondas; jurado de trabajo de grado o tesis, par evaluador y
participación en comité de evaluación. Los campos de año y mes también pueden
exigir que el fin no vaya antes del inicio. «Par evaluador MinCiencias» no es un
producto: depende de las áreas de actuación. 703 pruebas en verde y 14 de 14
mutaciones detectadas.

**5.4 Circulación y divulgación (2026-12-20):** doce tipos más en el catálogo,
sin migración. Circulación: consultoría científico-tecnológica, documento de
trabajo o policy brief, edición, informe técnico, nueva secuencia genética y red
de conocimiento especializado; el evento científico sigue primero. Divulgación
pública: desarrollo web, contenido digital audiovisual, de recursos gráficos y
sonoro, estrategia o contenido transmedia y publicación editorial no
especializada, con sus textos largos obligatorios y la certificación de alianza
como soporte. La lista de Producción muestra hasta cuatro faltantes por
producto. 708 pruebas en verde y 18 de 18 mutaciones detectadas.

**5.5 Producción técnica (2026-12-20):** veinte tipos más en el catálogo, sin
migración: carta o mapa, concepto técnico, diseño industrial, empresa de base
tecnológica, circuito integrado, dos innovaciones, nueva raza, población
mejorada, variedad vegetal, nuevo registro científico, planta piloto, producto
nutracéutico, otro producto tecnológico, prototipo, norma, protocolo de
vigilancia, reglamento técnico, signo distintivo y software. El motor admite
campos condicionales: la información del registro de diseño industrial,
circuito integrado y software solo aparece, se pide y se guarda con «El producto
tiene: Registro». 714 pruebas en verde y 19 de 19 mutaciones detectadas.

**5.6 Apropiación social (2026-12-20):** los cuatro procesos PASC en el
catálogo, sin migración: cadenas productivas, asuntos de interés social
(semilleros), insumos de política pública y trabajo con un centro de ciencia.
Comparten fecha, medio de verificación, licencia, las 35 casillas de tipo de
formato, proyecto y textos largos obligatorios, y cada uno adjunta su
certificación. El botón de guardar ya no desborda el ancho del móvil con nombres
de tipo largos. 718 pruebas en verde y 13 de 13 mutaciones detectadas.

**5.7 Creación y otros datos (2026-12-20):** cierra el catálogo de la Entrega
5, sin migración. Investigación + creación: empresa creativa y cultural, evento
artístico, obra o producto, registro de acuerdo de licencia y taller,
residencia o laboratorio de creación. Además, demás trabajos (producción
técnica), estancia posdoctoral y reconocimiento o premio, en «Otros datos y
reconocimientos». El catálogo queda con 62 tipos sueltos y los tres productos
del evento. 723 pruebas en verde y 17 de 17 mutaciones detectadas.

Lo que sigue en la Entrega 5 depende de capturas nuevas con una cuenta de
prueba: las opciones de las listas que hoy son texto libre y los subformularios
que CvLAC abre tras guardar (ver «Lo que las capturas no muestran» en
[referencia-cvlac.md](referencia-cvlac.md#lo-que-las-capturas-no-muestran)).

**Columnas del evento (2026-12-21):** con autorización de Juan, la migración
`0018_quitar_columnas_evento` quita de `publicacion` las ocho columnas que usaba
el evento antes de la Entrega 5 (`evento`, `modalidad`, `tipo_evento`, `ambito`,
`fecha_inicio`, `fecha_fin`, `roles`, `institucion`) y la restricción
`publicacion_fechas_validas`. Antes de generarla se comprobó que ninguna fila de
`main` ni de `revision` tenía datos en ellas. Aplicada en `revision` y, después
del despliegue del PR, en `main` el 2026-12-21 (ver [operacion.md](operacion.md)).
Producción siguió sin errores.

**Bot de carga, desarrollos web (2026-12-20):** la ficha del desarrollo web
también descarga para el bot: una entrada de `desarrollos_web/datos.json` y lo
que va en `config.json` de la cuenta. Autores y rutas de los PDF quedan siempre
pendientes; los códigos que no se conocen no se inventan. La acción pasa a
llamarse `descargarParaBot`. 728 pruebas en verde y 13 de 13 mutaciones
detectadas. Detalle en [bot-cvlac.md](bot-cvlac.md#desarrollos-web-2026-12-20).

**Bot de carga (2026-12-20):** Juan entregó `cvlac_bot`, scripts de Playwright
que llenan CvLAC desde un Chrome del equipo de la persona, que inicia sesión
ella misma. Decisión de Juan: Trayecta no entra a CvLAC; la ficha del evento
científico descarga el JSON que lee el bot y señala lo que falta traducir a
códigos de CvLAC. Con los códigos del bot, tipo de evento, participación de la
institución y subtipo de presentación pasan a listas cerradas, y los
coautores pasan al evento como integrantes. Sin migración. Detalle en
[bot-cvlac.md](bot-cvlac.md).

**Calendario (2026-12-18):** decisión de Juan: vista de mes de los recordatorios
en la app y botón «Añadir a mi calendario» (`.ics` o Google Calendar), sin
suscripción iCal. Sin migraciones; detalle en
[pantallas-entrega3.md](pantallas-entrega3.md#calendario-y-añadir-a-mi-calendario-2026-12-18).
