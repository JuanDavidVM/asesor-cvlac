# ADR-0009: Un solo modelo de datos, el del servidor

- **Estado:** Aceptada en `feature/trayecta`; falta la revisión de quien mantiene el backend
- **Fecha:** 2026-12-22
- **Reemplaza:** [ADR-0003](0003-evidencias-en-postgresql.md) y la tabla única de [ADR-0005](0005-catalogo-de-tipos-y-estado-calculado.md)

## Contexto

La interfaz Trayecta y el backend crecieron por separado. Trayecta guardaba todo
en una tabla `registro` con 34 tipos; `main` tenía ya en producción una tabla por
categoría, un catálogo de 65 tipos tomado de los formularios reales de CvLAC,
evidencias en Neon Object Storage, avisos por correo, respaldos y la autorización
de la Ley 1581. Mantener los dos obligaba a elegir qué datos perder.

## Decisión

1. **El modelo de `main` es el único.** Sus migraciones `0000` a `0018` no se
   tocan. Las tablas `registro`, `evidencia` y `recordatorio` de Trayecta no
   llegaron a Neon y desaparecen.
2. **`features/registros` es una capa de presentación.** Reúne las siete tablas en
   una lista, y para escribir llama a los casos de uso de cada categoría.
   Validación, cupos, propiedad y checklist son los mismos para cualquier pantalla.
3. **El catálogo que ven las pantallas se genera**: `propios.ts` describe los tipos
   con tabla propia y el resto sale de `features/productos/catalogo`. Un tipo nuevo
   se añade allí y aparece solo en agregar, CvLAC, guía, Excel y asistente.
4. **El soporte conviene, pero no bloquea.** Manda la regla del checklist: un
   registro está preparado cuando tiene lo que CvLAC marca con asterisco.
5. **«Actualizar» se calcula**: el registro cambió después de marcarlo
   (`actualizado_en > reportado_en`). No hay columna para eso.

## Qué se añadió al backend

| Cambio | Para qué |
|---|---|
| `linea_investigacion.reportado_en` | Marcar una línea como pasada a CvLAC, igual que lo demás |
| `recordatorio.motivo` | Que un recordatorio se cierre solo al llegar el soporte, completarse los datos o reportarse |
| Tabla `destacado` | Publicaciones de la portada ([ADR-0006](0006-publicaciones-y-rol-de-administrador.md)) |
| `moverEvidencia` | Pasar un soporte a otro registro sin volver a subirlo |
| `leerArchivo` | Ver un soporte dentro de la app sin abrir el CORS del bucket a lecturas |
| Importación en una transacción | Entran todas las filas o ninguna, y cuenta como una sola escritura para el límite por minuto |
| `server/almacen/local.ts` | Soportes en una carpeta, solo en la presentación local |

Todo cabe en una migración que solo añade: `0019_portada_y_marcas`.

## Consecuencias

- Las direcciones de las pantallas anteriores redirigen a su lugar de hoy
  (`next.config.ts`): siguen en correos y marcadores.
- Un soporte siempre pertenece a un registro: ya no hay archivos «sin vincular», y
  borrar un registro borra sus archivos.
- Guardar exige el mínimo de cada tabla (por ejemplo, revista y año en un
  artículo). Al importar un Excel, lo que falte se pide antes, fila por fila.
- El JSON para el bot de Python (`descargarParaBot`) sigue en el servidor, pero
  ninguna pantalla lo ofrece: lo reemplaza el marcador, que no exige instalar nada.
