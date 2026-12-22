# Pantallas de la Entrega 2

> Histórico: estas pantallas se reemplazaron el 2026-12-22 ([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)).

Pantallas sobre el backend de las etapas 2.1 a 2.4
([contratos-entrega2.md](contratos-entrega2.md)), con el mismo aspecto que la
Entrega 1.

## Rutas

| Ruta | Para qué | Operaciones |
|---|---|---|
| `/trayectoria` | Resumen: cuánto hay en cada sección y qué le falta para CvLAC | `listarFormacion`, `listarExperiencia`, `listarProyectos`, `listarIdiomas` |
| `/trayectoria/formacion` | Lista con búsqueda y filtro por estado; marcar como reportada, editar y borrar | `listarFormacion`, `marcarFormacionReportada`, `borrarFormacion` |
| `/trayectoria/formacion/nueva` | Elegir académica o complementaria y llenar sus campos | `crearFormacion` |
| `/trayectoria/formacion/[id]` | Editar; reemplaza el contenido completo | `consultarFormacion`, `actualizarFormacion` |
| `/trayectoria/experiencia` (y `/nueva`, `/[id]`) | Lo mismo para experiencia profesional | `*Experiencia` |
| `/trayectoria/proyectos` (y `/nueva`, `/[id]`) | Lo mismo para proyectos | `*Proyecto*` |
| `/trayectoria/idiomas` (y `/nueva`, `/[id]`) | Lo mismo para idiomas | `*Idioma*` |
| `/perfil#aportes` | Aportes y contribuciones, un solo texto de hasta 4000 caracteres | `actualizarPerfil` |
| `/inicio` | Añade el panel «Tu trayectoria» y sugiere escribir los aportes | las `listar*` de arriba |

Las rutas viven en `src/app/(privado)/trayectoria/`. Cada sección tiene un
`cliente.tsx` con sus campos, en el orden de CvLAC
([referencia-cvlac.md](referencia-cvlac.md)), y la conversión a lo que espera el
servidor.

## Piezas compartidas

`src/components/registros/`:

- `campos.ts`: tipos de campo y conversión entre formulario y servidor. Módulo
  puro, con pruebas en `tests/unidad/campos-formulario.test.ts`.
- `control-campo.tsx`: un campo según su clase. También lo usa publicaciones.
- `formulario-registro.tsx`: formulario con el checklist de CvLAC en vivo, que
  usa el mismo módulo de checklist que el servidor.
- `lista-registros.tsx`: lista con búsqueda, filtros, marca de reportado y
  borrado.

## Decisiones

- **Fechas de mes y año** con `<input type="month">`, que envía `AAAA-MM`, el
  formato del contrato.
- **Experiencia actual:** al marcar «¿Es tu institución actual?», la fecha de
  finalización se vacía y se desactiva, como exige el servidor.
- **Valor del proyecto:** se escribe en pesos con puntos de miles
  (`1.500.000`) y así se muestra al editar.
- **Idiomas:** el formulario exige los cinco campos, como CvLAC. Un idioma
  repetido muestra el error en el campo.
- **Nombres:** la pestaña se llama Trayectoria. La «Mi trayectoria» de la
  maqueta (línea de tiempo de la producción) queda para más adelante; si llega,
  habrá que darle otra ruta o integrarla en el resumen.

## Prueba con sesión real (2026-12-15)

En la cuenta de Juan, con datos ficticios que se borraron al terminar: crear,
editar, marcar y borrar en las cuatro secciones; error de graduación anterior al
inicio; valor `1,5` rechazado; idioma repetido con otra grafía; niveles vacíos;
aportes guardados y luego vaciados; id inexistente; buscador (Ctrl K). Sin
errores en la consola ni en el servidor. A 375 px ninguna de las pantallas
nuevas, ni Inicio ni Mi perfil, desborda a lo ancho.
