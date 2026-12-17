# Contratos de la Entrega 4 para Frontend

El piloto. Las operaciones no cambian de forma; se suman un código de error y
los cupos por cuenta. La forma de respuesta es la de
[Contratos de identidad](contratos-identidad.md).

Decisiones de Juan (2026-12-16):

- **Alojamiento:** Vercel, en la región `iad1` (Washington), junto a Neon
  `us-east-1`.
- **Correo de verificación:** SMTP de Brevo, con el mismo remitente verificado de
  los avisos, en lugar del remitente compartido de Neon.
- **Orden:** 4.1 aislamiento y cuotas; después despliegue, respaldos y SMTP.

## 4.1 Aislamiento y cuotas

### Límite de escrituras

Cada cuenta puede hacer hasta **60 escrituras por minuto**: crear, actualizar,
borrar, marcar, completar, preparar o confirmar una subida. Leer, listar y
descargar no cuentan. Se cuentan también los intentos que luego no pasan la
validación. Pasarse responde:

| `codigo` | HTTP | `mensaje` |
|---|---|---|
| `DEMASIADAS_PETICIONES` | 429 | «Hiciste muchos cambios seguidos. Espera un minuto y vuelve a intentarlo.» |

Llega sin `errores` de campo, así que las pantallas actuales ya lo muestran como
mensaje general. Una persona editando a mano no llega al límite; subir 10
archivos son 20 escrituras.

### Cupos por cuenta

Crear más allá del cupo responde `CONFLICTO` con un mensaje como «Tu cuenta llegó
al máximo de 300 proyectos. Borra alguno para crear otro.»
(`features/comun/cupos.ts`).

| Clase | Cupo |
|---|---|
| Publicaciones | 1000 |
| Formación | 100 |
| Experiencia | 100 |
| Proyectos | 300 |
| Idiomas | 30 |
| Líneas de investigación | 50 |
| Recordatorios | 500 |
| Evidencias | 100 por cuenta y 10 por registro (Entrega 3) |

Están muy por encima de una hoja de vida real: frenan que alguien llene la base a
punta de scripts.

## 4.6 Datos personales (Ley 1581)

Decisiones de Juan (2026-12-16): responsable el equipo del proyecto;
autorización con casilla al crear la cuenta y pantalla para quien no la tenga;
copia de los datos y borrado de la cuenta desde la app.

### Registro

`registrar` exige ahora la casilla `autoriza` (`true`, `"on"` o `"true"`). Sin
ella responde `VALIDACION` con `errores.autoriza`. El componente
`CasillaAutorizacion` (`src/components/cuenta/`) la pinta con el enlace a la
política.

### Acciones de `src/features/cuenta/acciones.ts`

Ninguna recibe identificadores: todas actúan sobre la cuenta de la sesión.

| Acción | Entrada | Respuesta |
|---|---|---|
| `consultarAutorizacion()` | — | `{ autorizacion: { version, medio, aceptadaEn } \| null }` |
| `confirmarAutorizacion(entrada)` | `{ autoriza }` o el formulario | `{ autorizacion }`; sin casilla, `VALIDACION` en `autoriza` |
| `descargarDatos()` | — | `{ datos }`: el JSON completo, sin claves internas |
| `borrarCuenta(entrada)` | `{ contrasena, confirmacion }` | `{ borrada: true, archivosPendientes }`; contraseña errónea o frase distinta de «BORRAR MI CUENTA», `VALIDACION` en ese campo. Cierra la sesión |

### Rutas

- `/privacidad`: pública.
- `/autorizacion`: exige sesión; el layout privado manda aquí a quien no tenga
  la autorización vigente. Permite autorizar, cerrar sesión o borrar la cuenta.
- `/cuenta`: «Mi cuenta y datos», en el menú del avatar.
- Tras borrar, `/acceso?aviso=borrada`.
