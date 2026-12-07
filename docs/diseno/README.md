# Diseño de Trayecta (maqueta)

Esta carpeta guarda la maqueta navegable de la interfaz de Asesor CvLAC. El nombre de trabajo es **Trayecta**. Es la referencia visual del Frontend (rol A) y se debe leer junto con el [Backlog](../../BACKLOG.md), el [Plan de trabajo](../plan-de-trabajo.md) y los contratos del backend ([identidad](../contratos-identidad.md) y [perfil](../contratos-perfil.md)).

La maqueta **no es código de producción**. Son tres archivos HTML con datos ficticios que muestran cómo debe verse y comportarse la aplicación. Las pantallas reales se construyen en `src/app` con Next.js, siguiendo esta guía.

Se exploraron seis direcciones (A, B, C, D, E y 2.0). Se eligió la **B · Producto luminoso** y se descartaron las demás. Las piezas útiles de las otras propuestas ya están integradas en la B: la ruta con paradas, la gráfica anotada, la constelación de grupos y el collage de la línea de tiempo.

## Contenido

| Archivo | Qué es |
|---|---|
| `maqueta/Portada.dc.html` | Página pública (landing): presenta el producto y lleva a la app |
| `maqueta/App.dc.html` | La app del investigador con todas sus vistas, conectadas entre sí |
| `maqueta/Flujos.dc.html` | Catálogo de flujos y estados de carga, vacío y error por historia |
| `maqueta/support.js` | Intérprete mínimo para ver los `.dc.html` en local |
| `herramientas/revisar-etiquetas.py` | Revisa que las etiquetas HTML de un `.dc.html` estén balanceadas |
| `plan-maqueta.md` | Plan original y fichas de las 18 referencias de inspiración |
| `inspiracion.md` | Resumen de las referencias visuales |

## Cómo verla en local

Los archivos usan `support.js`, así que conviene servirlos por HTTP:

```
cd docs/diseno/maqueta
python -m http.server 8765 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:8765/Portada.dc.html` o `App.dc.html`. Cada vista de la app tiene su propia dirección con `#`: por ejemplo `App.dc.html#copiar`, `#importar`, `#acceso` o `#bienvenida`. Se revisó en un ancho de 1440 px.

La maqueta también está publicada en un lienzo de Claude Design que tiene comentarios por zona. Ese lienzo es solo para revisar: **la fuente es este repositorio**.

### Formato `.dc.html`

- Todo el marcado está dentro de `<x-dc>`. Las fuentes y los estilos van en `<helmet>`.
- Los valores se pintan con `{{objeto.campo}}`. Las listas usan `<sc-for list="{{...}}" as="x">` y las condiciones usan `<sc-if value="{{...}}">`.
- La lógica está en `<script type="text/x-dc">`: `class Component extends DCLogic`, con `renderVals()` y `this.setState(...)`.

Reglas que se aprendieron al iterar la maqueta:

- `setState` vuelve a crear el DOM, así que un input pierde el foco. Por eso los formularios van con `onSubmit` e inputs no controlados.
- Un `sc-if` dentro de un `sc-for` anidado no se pinta bien. En esos casos se alterna `display:none`.
- Las animaciones de scroll usan `animation-timeline: view()`. **No se usan `scale`, `rotate` ni `blur` en texto**, porque lo dejaban borroso.
- Antes de guardar, conviene correr `python herramientas/revisar-etiquetas.py maqueta/App.dc.html`.

## Identidad visual

| Token | Valor | Uso |
|---|---|---|
| Azul UNIAJC | `#004F9F` | Acción principal, enlaces, progreso |
| Azul profundo | `#00427E` | Hover, degradados |
| Azul claro | `#7FA9DB` / `#9CC3FF` | Trazos secundarios, foco |
| Tinta | `#0A1628` / `#081220` | Texto, superficies oscuras (copiador acoplado, CTA) |
| Texto secundario | `#4A5568` / `#8394B0` | Descripciones, metadatos |
| Bordes | `#E6EBF3` | Tarjetas y separadores |
| Fondo suave | `#F4F8FD` / `#EAF2FB` | Chips, bandas |
| Error | `#B42318` sobre `#FDECEA` | Mensajes de error, cerrar sesión |

- **Tipografías:** Geist (interfaz), Geist Mono (identificadores, fechas y etiquetas pequeñas) e Instrument Serif en cursiva (acentos de los titulares).
- **Formas:** tarjetas con radio de 20 a 28 px, botones en píldora y sombras azuladas suaves.
- **Motivo:** la línea de trayecto con paradas, que aparece en el hero, la ruta y el CTA.
- **Color:** blanco con azul. El amarillo institucional casi no se usa.

## Portada

En orden:

1. Fondo aurora con grano.
2. Barra de navegación de vidrio. Es fija y se compacta con histéresis para que no parpadee.
3. Hero con la tarjeta de ruta.
4. Cinta de plataformas.
5. "El problema", contado como una línea de tiempo.
6. "Desde tu Excel", que lleva a `App#importar`.
7. "Tu carrera, ordenada", con la gráfica anotada.
8. Bento de la plataforma: tarjeta de revisión interactiva y carpeta de evidencias.
9. Ruta con anillos de progreso.
10. Flujo de trabajo.
11. "Lo que nadie más hace".
12. Constelación de grupos de investigación por categoría.
13. Preguntas frecuentes.
14. CTA "Empecemos."
15. Pie de página.

Además tiene una barra de progreso de scroll y respeta `prefers-reduced-motion`.

## App del investigador

La vista activa vive en el estado `view` y se puede abrir directamente con el `#` de la dirección. El encabezado tiene:

- las pestañas,
- "✦ Preguntar" (`Ctrl K`), que abre la paleta del asistente,
- "+ Registro",
- el menú de perfil.

El botón "← Volver a …" usa una pila de historial.

| Vista | Qué muestra | Historia |
|---|---|---|
| `acceso` | Inicio de sesión | HU-03 |
| `bienvenida` | Primer ingreso y elección de punto de partida | HU-01 |
| `inicio` | "Tu siguiente paso", ruta, revisión, guía, recordatorios, línea de registros, evidencias y grupo | HU-10 |
| `registros` | Lista por categoría, detalle con historial y acciones Copiar, Marcar reportado y Deshacer | HU-02, 04, 05, 06, 08 |
| `nuevo` | 5 familias y 26 subtipos de producto, cada uno con sus campos y su checklist | HU-02, 04, 05, 06, 08, 10 |
| `copiar` | Cola de "listos para CvLAC", paso a paso por campo, copia real al portapapeles y copiador acoplado compacto | HU-10 |
| `guia` | Guía de CvLAC en 7 capítulos con pasos marcables e ilustraciones esquemáticas | HU-10 |
| `evidencias` | Registro de soportes con filtros, pestaña "Sin soporte" y subida que sugiere el registro a vincular | HU-07 |
| `recordatorios` | El más urgente, franja de 14 días, grupos, posponer +7 días, completar o deshacer y crear | HU-09 |
| `trayectoria` | Línea de tiempo por categoría (cada punto es un registro, coloreado por estado, y se puede abrir), indicadores en vivo, avance "en CvLAC" por categoría, siguiente paso, y Formación y Experiencia | HU-04, HU-08, HU-10 |
| `importar` | Importar desde Excel en 3 pasos. Las filas importadas pasan a Registros | Fuera del backlog |

### Ciclo de vida de un registro

`Pendiente` (faltan campos) → `Preparado` (completo y listo para copiar) → `Reportado` (ya está en CvLAC, con su fecha) → `Actualizar` (se editó después de reportarlo).

El backlog (HU-10) define los tres primeros estados. **`Actualizar` es una propuesta del diseño** y hay que acordarla con backend antes de implementarla.

### Cómo se conectan las vistas

- **Registros ↔ Copiar.** "Copiar a CvLAC" abre ese registro en la cola. Al terminar, "Ya lo guardé en CvLAC" lo marca como reportado, y se puede deshacer.
- **Evidencias ↔ Registros ↔ Recordatorios.** Al subir un soporte se vincula a un registro, y eso cierra el recordatorio "falta soporte".
- **Mi trayectoria ↔ Registros.** Cada punto abre su registro, y "+ Agregar" abre `nuevo` con el tipo ya elegido.
- **Asistente.** La paleta `Ctrl K` acepta texto libre y tiene accesos directos a las vistas.
- **Perfil.** El menú muestra el porcentaje listo para CvLAC y enlaces a Mi trayectoria, Agregar formación o experiencia, Guía y Cerrar sesión.

### Datos de la maqueta

Todos los datos son **ficticios**. La persona de ejemplo es "Laura Mejía · GRINTIC". Los registros están en el arreglo `RR`, con la forma `[id, título, categoría, estado, año, campos completos, evidencia, tamaño, fecha]`, y las categorías son `CATS`. Ningún dato de la maqueta debe pasar a semillas ni a pruebas sin revisarlo.

## Alineación con el backend actual

El backend ya tiene identidad (registro, verificación por código, acceso, cierre y restablecimiento) y perfil del investigador (Etapas 1.1 a 1.3, en `main`). La maqueta se diseñó antes, así que estos son los ajustes que hay que hacer al pasarla a pantallas reales:

| Tema | Contrato del backend | Estado en la maqueta | Qué hacer |
|---|---|---|---|
| Rutas | El guardia redirige a `/acceso` y a `/verificar-correo?correo=...` | Hay `#acceso` y `#bienvenida`, pero no hay pantalla de código | Diseñar **crear cuenta**, **verificar correo con código** (de 4 a 10 dígitos, no fijar 6) y **restablecer contraseña con código** |
| Contraseña | De 10 a 128 caracteres, sin reglas de composición | No hay registro | Ayuda con la longitud mínima, sin pedir símbolos ni mayúsculas |
| Error de acceso | Mismo mensaje si el correo no existe o si la clave está mal | Ya usa "El correo o la contraseña no coinciden" | Mantener |
| Restablecer | Siempre responde éxito | El enlace "¿Olvidaste tu contraseña?" no lleva a nada | El texto debe decir "si ese correo está registrado, te llegará un código" |
| Correo | Cualquier correo válido | Dice "Correo institucional" | Cambiar a "Correo" o confirmar la restricción con backend |
| "Recordarme" | No hay en el contrato | Aparece un checkbox | Quitarlo o acordarlo |
| Perfil | `tituloProfesional`, `areaInvestigacion`, `institucion` y `resumen`, todos opcionales | El menú de perfil no tiene la pantalla de edición | Diseñar **Mi perfil** con esos cuatro campos y guardado parcial |
| Errores | `{ ok, codigo, mensaje, errores }` con los errores indexados por campo | Hay errores de ejemplo en `Flujos` | Pintar `mensaje` y `errores[campo]` junto a cada input |
| Propietario | Nunca se envía desde el navegador | No aplica | No poner IDs de usuario en formularios ni en URLs |

### Orden sugerido por entregas

1. **Entrega 1:** `acceso`, registro y verificación, `bienvenida`, perfil, `registros` y `nuevo` (solo la familia de publicaciones), checklist de publicaciones en `inicio` y `copiar`.
2. **Entrega 2:** formación, proyectos, contribuciones y experiencia en `nuevo` y `registros`, más `trayectoria`.
3. **Entrega 3:** `evidencias` y `recordatorios`.

### Fuera del backlog (propuestas)

Estas piezas no están en el backlog. Se dejan como propuesta para acordar con el equipo:

- **Importar desde Excel.** Muchos investigadores llevan su trayectoria en Excel y la pasan a mano a CvLAC.
- **Asistente con IA** (paleta `Ctrl K`).
- **Copiador acoplado** con atajo `Ctrl Shift C`.
- **Constelación de grupos** en la portada.
- **Estado `Actualizar`.**

## Advertencias de exactitud

- Los nombres de menús y botones de CvLAC en la guía son **aproximados**. Se tomaron de manuales públicos de MinCiencias y hay que verificarlos contra CvLAC real antes de publicarlos.
- Las cuatro familias de productos de MinCiencias están confirmadas, pero los subtipos de `nuevo` **no se verificaron uno por uno** contra el modelo de medición vigente.
- Los datos de grupos y categorías de la portada son ilustrativos.

## Cómo seguir trabajando

1. Editar los `.dc.html` de `maqueta/` y revisarlos en local.
2. Correr `herramientas/revisar-etiquetas.py` sobre el archivo editado.
3. Abrir un PR con capturas de la vista que cambió.
4. Al construir una pantalla real, enlazar en el PR la vista correspondiente de la maqueta y la fila de la tabla de alineación que resuelve.
