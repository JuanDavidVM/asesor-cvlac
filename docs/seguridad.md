# Seguridad de la Entrega 1

Controles del backend y la prueba que demuestra cada uno. Las pruebas de
integración corren en CI contra un PostgreSQL desechable, con dos cuentas
ficticias por caso.

## Aislamiento entre cuentas

| Regla | Dónde se aplica | Prueba |
|---|---|---|
| El propietario sale de la sesión, nunca del navegador | `src/server/operacion.ts`; casos de uso con `{ db, usuarioId }` | `ignora un propietario o un id enviados por el navegador`; perfil: `no modifica el perfil de otra aunque envíe su identificador` |
| A solo ve lo suyo, B solo lo suyo | Filtro por propietario en cada consulta | `cada cuenta lista y consulta solo lo suyo`; perfil: `cada cuenta ve solo su perfil`, `los enlaces de una cuenta no se ven ni se tocan desde otra`; líneas, formación, experiencia, proyectos, idiomas y recordatorios: `cada cuenta ve solo lo suyo y lo ajeno responde como inexistente` |
| A no modifica ni borra lo de B | Propiedad y escritura en una sola sentencia (`where id and propietario`) | `una cuenta no modifica ni borra lo de otra`; `valida la marca y no permite marcar lo ajeno` |
| Lo ajeno no se distingue de lo inexistente | Mismo `NO_ENCONTRADO` en ambos casos | `lo ajeno responde exactamente igual que lo inexistente` |
| Sin sesión o sin correo verificado, nada | `exigirSesionVerificada` antes de validar o abrir la base | `rechaza todas las operaciones sin sesión o sin correo verificado`, en perfil, publicaciones y líneas |
| Borrar la cuenta borra sus datos y no los ajenos | Claves foráneas con borrado en cascada | `borrar la cuenta borra sus publicaciones y deja las ajenas` |

Cada regla se comprobó rompiéndola a propósito en el código: la prueba
correspondiente falla.

## Otras medidas

| Medida | Detalle |
|---|---|
| Rutas privadas | Layout de `(privado)` con `force-dynamic`, sin caché compartida. Falla cerrada si Neon no responde |
| Validación de servidor | Zod en cada operación; la base repite lo obligatorio con `CHECK` |
| Enlaces | Solo `http` y `https`: un `javascript:` no llega a la pantalla |
| Errores | Al navegador, solo el mensaje en español. Al registro del servidor, código, restricción y tabla de PostgreSQL, sin los valores que escribió la persona (`resumenParaRegistro`) |
| Enumeración de cuentas | Mismo mensaje para cuenta inexistente y contraseña errónea; el restablecimiento siempre responde éxito |
| Secretos | Solo en `.env.local`; el entorno falla con el nombre de la variable, nunca con su valor |
| Registro de acciones | `next.config.ts` desactiva el registro de argumentos de Server Actions: incluía contraseñas y códigos en claro |
| Proxy de sesión | `src/proxy.ts` renueva la cookie y redirige sin sesión, pero es una capa adicional: el layout y cada operación comprueban por su cuenta |

## Pendiente antes del piloto

- Desactivar `allow_localhost` y registrar `trusted_origins` en Neon.
- Crear la rama de revisión de Neon, con su propia `NEON_AUTH_BASE_URL`.
- SMTP propio para el correo de verificación.
- Límite de peticiones propio en las operaciones de escritura. Hoy solo limita el
  servicio de identidad.
- Repetir el recorrido de dos cuentas en la interfaz cuando el Frontend la tenga.
