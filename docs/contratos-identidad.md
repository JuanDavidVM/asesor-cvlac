# Contratos de identidad para Frontend

Operaciones de la Etapa 1.2. Son Server Actions de
`src/features/auth/acciones.ts`: se importan y se llaman, no hay endpoints REST
que construir a mano.

## Forma de respuesta

Todas devuelven lo mismo:

```ts
// Éxito
{ ok: true, datos: { ... } }

// Error
{ ok: false, codigo: CodigoError, mensaje: string, errores: Record<string, string[]> }
```

`errores` está indexado por **nombre de campo del formulario**, así que se puede
pintar cada mensaje junto a su input. `mensaje` es el texto general, ya en
español y apto para mostrar.

Ninguna operación redirige: la navegación es decisión del Frontend.

### Códigos de error

| `codigo` | HTTP | Qué significa | Qué hacer en pantalla |
|---|---|---|---|
| `VALIDACION` | 422 | Datos mal formados | Pintar `errores` por campo |
| `NO_AUTENTICADO` | 401 | Sin sesión, credenciales incorrectas o correo sin verificar | Mostrar `mensaje`, llevar a acceso o a verificación |
| `SIN_PERMISO` | 403 | Hay sesión pero el recurso es de otra persona | Mostrar `mensaje` |
| `NO_ENCONTRADO` | 404 | El registro no existe | Mostrar `mensaje` |
| `CONFLICTO` | 409 | Choca con el estado actual, p. ej. correo ya registrado | Pintar `errores` |
| `DEMASIADAS_PETICIONES` | 429 | Demasiadas escrituras seguidas de una cuenta (Entrega 4) | Mostrar `mensaje` |
| `ERROR_INTERNO` | 500 / 503 | Fallo inesperado o servicio de identidad caído | Mostrar `mensaje`, ofrecer reintentar |

## Reglas de validación

| Campo | Regla |
|---|---|
| `nombre` | 2 a 120 caracteres. Se recortan espacios |
| `correo` | Correo válido. Se recorta y se pasa a minúsculas |
| `contrasena` | 10 a 128 caracteres. Sin exigir mayúsculas, números ni símbolos (NIST SP 800-63B: la longitud aporta más que las reglas de composición) |
| `codigo` | Solo dígitos. Se aceptan espacios y guiones al pegar, se limpian antes de validar |

Al **iniciar sesión** la contraseña solo se valida como no vacía: una cuenta
creada con una política anterior debe poder entrar.

## Operaciones

### `registrar({ nombre, correo, contrasena })`

Crea la cuenta. Neon envía un código de verificación al correo.

- Éxito: `{ requiereVerificacion: true, correo }` → llevar a la pantalla de código.
- `CONFLICTO` con `errores.correo` si el correo ya existe.

### `verificarCorreo({ correo, codigo })`

- Éxito: `{ verificado: true }`. **Queda sesión abierta**, porque en Neon está
  activo el inicio automático tras verificar. No hay que pedir la contraseña.
- `VALIDACION` con `errores.codigo` si el código es incorrecto o expiró. El
  servicio usa el mismo código de error para ambos casos, así que el mensaje
  es "El código no es válido o ya expiró. Solicita uno nuevo." No se puede
  distinguir uno de otro en pantalla.

### `reenviarCodigoVerificacion({ correo })`

- Éxito: `{ enviado: true }`. Conviene limitar los reintentos en pantalla: el
  servicio aplica su propio límite y responderá con un mensaje de espera.

### `iniciarSesion({ correo, contrasena })`

- Éxito: `{ sesion: { usuarioId, correo, nombre, correoVerificado } }`.
- `NO_AUTENTICADO` si las credenciales no sirven. **El mensaje es el mismo si el
  correo no existe o si la contraseña está mal**, a propósito: si se
  distinguieran, cualquiera podría comprobar qué correos están registrados. No
  conviene matizarlo en pantalla.
- `NO_AUTENTICADO` con mensaje sobre verificar el correo si la cuenta existe pero
  no está verificada → llevar a la pantalla de código.

### `cerrarSesion()`

- Éxito: `{ cerrada: true }`.

### `solicitarRestablecimiento({ correo })`

- **Siempre devuelve éxito**, exista la cuenta o no, por la misma razón
  anti-enumeración. La pantalla debe decir algo como "si ese correo está
  registrado, te llegará un código", nunca "no encontramos esa cuenta".
- Solo falla con `VALIDACION` si el correo está mal escrito.

### `comprobarCodigoRestablecimiento({ correo, codigo })`

Comprueba el código **sin gastarlo**, para pedir la contraseña nueva solo cuando
el código ya es correcto. La pantalla de recuperación va en tres pasos: pedir el
código, comprobarlo y elegir la contraseña.

- Éxito: `{ valido: true }`.
- `VALIDACION` con `errores.codigo` si el código es incorrecto o expiró.
- Es una ayuda de la pantalla: `restablecerContrasena` vuelve a comprobar el
  código al final, y si venció entre tanto responde `errores.codigo`.

### `restablecerContrasena({ correo, codigo, contrasena })`

- Éxito: `{ restablecida: true }`. **Las sesiones anteriores quedan
  invalidadas**, así que hay que pedir iniciar sesión de nuevo.
- `VALIDACION` con `errores.codigo` o `errores.contrasena`.
- Si el servicio rechaza la contraseña por su propia política, llega en
  `errores.contrasena` aunque haya pasado nuestra validación de longitud.

### `sesionActual()`

- Éxito: `{ sesion }` o `{ sesion: null }`. Para pintar el estado de acceso.

## Rutas privadas

Todo lo que viva bajo `src/app/(privado)/` queda detrás de la comprobación de
sesión del layout. `(privado)` es un grupo de rutas: no aparece en la URL.

Para añadir una pantalla privada, basta crearla dentro de esa carpeta. Dos
condiciones:

1. Exportar `export const dynamic = "force-dynamic"`. La sesión depende de
   cookies; sin esto Next podría prerenderizar la página en el build y servir
   contenido privado desde caché.
2. Llamar a `exigirSesionEnRuta()` de `@/server/auth/guardia` si la pantalla
   necesita los datos de la sesión. Devuelve la sesión y redirige por su cuenta
   si no hay.

Redirecciones del guardia: sin sesión → `/acceso`. Con sesión pero correo sin
verificar → `/verificar-correo?correo=...`. Esas dos rutas las implementa el
Frontend; el backend solo decide cuándo redirigir.

`src/app/(privado)/panel/page.tsx` es un marcador mínimo que existe para poder
comprobar el criterio de acceso. Se puede reemplazar por completo mientras
conserve la llamada al guardia.

## Lo que el Frontend no debe hacer

- **No enviar el identificador del propietario** en formularios ni en la URL. El
  servidor lo saca de la sesión y solo de ahí. Un campo `usuarioId` que llegue
  del navegador se ignora.
- **No confiar en el layout como única protección.** Protege lo que se pinta, no
  una Server Action invocada directamente. Cada operación privada comprueba la
  sesión por su cuenta; eso es deliberado y no hay que quitarlo.
- **No mostrar el mensaje técnico de un error.** `mensaje` ya viene listo para
  mostrar; el detalle interno se queda en los registros del servidor.
