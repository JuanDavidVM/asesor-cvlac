# Seguridad de la Entrega 1

Controles del backend y la prueba que demuestra cada uno. Las pruebas de
integración corren en CI contra un PostgreSQL desechable, con dos cuentas
ficticias por caso.

## Aislamiento entre cuentas

| Regla | Dónde se aplica | Prueba |
|---|---|---|
| El propietario sale de la sesión, nunca del navegador | `src/server/operacion.ts`; casos de uso con `{ db, usuarioId }` | `ignora un propietario o un id enviados por el navegador`; perfil: `no modifica el perfil de otra aunque envíe su identificador` |
| A solo ve lo suyo, B solo lo suyo | Filtro por propietario en cada consulta | `cada cuenta lista y consulta solo lo suyo`; perfil: `cada cuenta ve solo su perfil`, `los enlaces de una cuenta no se ven ni se tocan desde otra`; líneas, formación, experiencia, proyectos, idiomas y recordatorios: `cada cuenta ve solo lo suyo y lo ajeno responde como inexistente`; evidencias: `cada cuenta ve, descarga y borra solo lo suyo; lo ajeno responde como inexistente` |
| A no modifica ni borra lo de B | Propiedad y escritura en una sola sentencia (`where id and propietario`) | `una cuenta no modifica ni borra lo de otra`; `valida la marca y no permite marcar lo ajeno` |
| Lo ajeno no se distingue de lo inexistente | Mismo `NO_ENCONTRADO` en ambos casos | `lo ajeno responde exactamente igual que lo inexistente` |
| Sin sesión o sin correo verificado, nada | `exigirSesionVerificada` antes de validar o abrir la base | `rechaza todas las operaciones sin sesión o sin correo verificado`, en perfil, publicaciones y líneas |
| Quien administra solo ve a quien le dio permiso, y nunca correo, archivos ni contenido | Todas las consultas de `features/seguimiento/casos-de-uso.ts` filtran por `comparte_avance_en` | `tests/integracion/seguimiento.test.ts` |
| Borrar la cuenta borra sus datos y no los ajenos | Claves foráneas con borrado en cascada | `borrar la cuenta borra sus publicaciones y deja las ajenas` |
| Ninguna operación se salta la sesión ni el límite | Inventario automático de `src/features/*/operaciones.ts` y `acciones.ts`: cada operación es lectura o escritura por su nombre, sin sesión verificada no toca la base ni el almacenamiento, las escrituras pasan por `escrituraPrivada` y cada acción del servidor solo delega en su operación | `tests/unidad/inventario-operaciones.test.ts`. Una operación nueva queda cubierta sin añadirla a mano |

Cada regla se comprobó rompiéndola a propósito en el código: la prueba
correspondiente falla.

## Otras medidas

| Medida | Detalle |
|---|---|
| Rutas privadas | Layout de `(privado)` con `force-dynamic`, sin caché compartida. Falla cerrada si Neon no responde |
| Validación de servidor | Zod en cada operación; la base repite lo obligatorio con `CHECK` |
| Enlaces | Solo `http` y `https`: un `javascript:` no llega a la pantalla |
| Errores | Al navegador, solo el mensaje en español. Al registro del servidor, código, restricción y tabla de PostgreSQL, sin los valores que escribió la persona (`resumenParaRegistro`) |
| Límite de escrituras | 60 por minuto y cuenta, contadas en PostgreSQL (`limite_escritura`) porque la app corre en varias instancias. Va antes de validar, así que también frena envíos inválidos. Prueba: `tests/integracion/limites.test.ts` |
| Cupos por cuenta | Tope de registros por clase al crear, con la fila del investigador bloqueada para que dos creaciones a la vez no se cuelen ([contratos-entrega4.md](contratos-entrega4.md)) |
| Respaldos | Diarios y bajo pedido, cifrados con AES-256-GCM y una clave que solo tiene Juan: llevan correos y hashes de contraseñas. Se comprueban al crearlos y se restauran solo en una base vacía. Prueba de restauración en [operacion.md](operacion.md#respaldos-y-recuperación) |
| Enumeración de cuentas | Mismo mensaje para cuenta inexistente y contraseña errónea; el restablecimiento siempre responde éxito |
| Secretos | Solo en `.env.local`; el entorno falla con el nombre de la variable, nunca con su valor |
| Registro de acciones | `next.config.ts` desactiva el registro de argumentos de Server Actions: incluía contraseñas y códigos en claro |
| Archivos | Bucket privado con CORS solo para los orígenes de la app, solo `PUT` y solo `content-type`; una consulta previa desde otro origen recibe 403 (`npm run evidencias:cors`). El navegador solo recibe URLs firmadas de 5 minutos (subida, con tamaño y tipo firmados) o de 1 minuto (descarga, forzada como adjunto), emitidas tras comprobar sesión y propiedad. Al confirmar, el servidor compara tamaño, tipo y primeros bytes con lo declarado y borra lo que no coincide. Las claves no contienen el nombre original ni salen al navegador. Topes de 5 MB, 10 por registro y 100 por cuenta |
| Avisos por correo | Solo a correos verificados y solo de recordatorios propios. Lo que escribió la persona se escapa en el HTML y el asunto va en una línea. El registro de GitHub Actions solo muestra cuentas, nunca correos ni títulos. `DATABASE_URL` y la clave de Brevo viven como secretos del repositorio |
| Datos personales (Ley 1581) | Autorización obligatoria al crear la cuenta y pantalla para quien no la tenga en la versión vigente de la política; guardada con fecha, versión y medio. La persona descarga todos sus datos y borra su cuenta desde la app; el borrado pide la contraseña. La exportación filtra por la cuenta de la sesión y no incluye claves del almacenamiento; una prueba obliga a que toda tabla nueva se exporte o se excluya con motivo |
| Escritura en `neon_auth` | La única: borrar la fila de `neon_auth.user` de la propia cuenta al borrarla, que arrastra sesiones y datos en cascada. Son datos, no estructura: las migraciones siguen sin tocar ese esquema |
| Calendario | «Añadir a mi calendario» se genera en el navegador con los datos de la ficha. Los enlaces de Google y Outlook llevan solo título, fecha y enlace a la agenda, nunca la nota; una prueba lo comprueba. Sin suscripción iCal: no hay URL secreta que filtre recordatorios |
| Productos del catálogo | Los campos propios van en JSON y solo se guarda lo que su tipo declara, validado en el servidor con el catálogo; la base exige un objeto y un tope de tamaño. Un producto dentro de otro solo admite un padre de la misma cuenta: lo comprueba la operación y lo repite la base con una clave foránea compuesta. Prueba: `tests/integracion/productos.test.ts` |
| Bot de Python | Ya no se ofrece en pantalla ([bot-cvlac.md](bot-cvlac.md)); su JSON sigue en el servidor y solo con datos propios |
| Administradores | Solo un administrador nombra o quita. Se comprueba al entrar y otra vez dentro del candado. Nadie se quita a sí mismo ni quita al que viene de la base. Prueba: `tests/integracion/administradores.test.ts` |
| Lectura de GrupLAC | Solo administradores y la tarea semanal. La dirección se arma con el código, solo cifras, así que siempre es GrupLAC; sin redirecciones, con tope de tamaño y de tiempo. No se guardan personas |
| Extensión y botón de CvLAC | Corren en el navegador de la persona. No ven la contraseña ni presionan Guardar. Todo el código de la extensión va en su paquete |
| Proxy de sesión | `src/proxy.ts` renueva la cookie y redirige sin sesión, pero es una capa adicional: el layout y cada operación comprueban por su cuenta |

## Pendiente antes del piloto

- Cargar `RESPONSABLE_DATOS` y `CONTACTO_DATOS` en Vercel: sin ellos la
  política no dice a quién escribir. Pedir que la universidad o un abogado
  revise el texto de `/privacidad`.
- Remitente institucional para los correos de identidad y de avisos: hoy es una
  dirección personal de Gmail ([operacion.md](operacion.md#correo-de-verificación)).
- Confirmar con quien revise la política el permiso «Compartir mi avance» ([ADR-0010](adr/0010-seguimiento-con-permiso.md)).
- Los secretos de GitHub Actions dan acceso a la base de producción: revisar
  quién administra el repositorio y rotarlos si cambia el equipo.
- Las evidencias no se analizan con antivirus: se comprueba el formato, no el
  contenido. Se descargan como adjunto, nunca se muestran dentro de la app.
- Repetir el recorrido de dos cuentas en la interfaz cuando el Frontend la tenga.
