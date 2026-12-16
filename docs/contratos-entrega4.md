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
