# Pantallas de la Entrega 3

Pantallas sobre el backend de las etapas 3.1 a 3.3
([contratos-entrega3.md](contratos-entrega3.md)), con el mismo aspecto que las
entregas anteriores.

## Rutas

| Ruta | Para qué | Operaciones |
|---|---|---|
| `/recordatorios` | Vencidos, próximos y hechos, con «✓ Hecho», editar y borrar. `?ver=hechos` y `?ver=todos` cambian la vista | `listarRecordatorios`, `completarRecordatorio`, `borrarRecordatorio` |
| `/recordatorios/nuevo` | Crear. Con `?tipo=…&id=…` llega desde un registro: lo trae elegido y vuelve a él al guardar | `crearRecordatorio` y las `listar*` de los registros |
| `/recordatorios/[id]` | Editar; reemplaza el contenido completo | `consultarRecordatorio`, `actualizarRecordatorio` |
| `/evidencias` | Todas las evidencias, con filtro por categoría y búsqueda; descargar, borrar y subir eligiendo el registro | `listarEvidencias`, `descargarEvidencia`, `borrarEvidencia`, `prepararSubida`, `confirmarSubida` |
| Edición de cada registro | Bajo el formulario: sus evidencias, con subida, y sus recordatorios, con «Nuevo recordatorio» | las mismas, con `{ registroTipo, registroId }` |
| `/inicio` | Añade el panel «Próximos plazos» | `listarRecordatorios` |

La cabecera suma las pestañas Evidencias y Recordatorios, y el buscador (Ctrl K)
las acciones «Nuevo recordatorio» y «Subir evidencia».

## Piezas

- `src/components/registros/ligados.ts`: ruta de edición de cada registro, valor
  `tipo:id` de las listas y agrupación por categoría. Módulo puro.
- `src/components/registros/selector-registro.tsx`: lista de registros propios por
  categoría. Las opciones las arma `src/app/(privado)/opciones-registro.ts` en el
  servidor, con las `listar*` de cada categoría.
- `src/components/registros/apoyos-registro.tsx`: panel de evidencias y
  recordatorios bajo el formulario de un registro.
- `src/components/recordatorios/`: `plazo.ts` (puro: «Vence en 3 días», el aviso
  en palabras, la fecha sin depender del idioma del navegador) y la lista.
- `src/components/evidencias/`: `archivo.ts` (puro: tipo por extensión si el
  navegador no lo da, límite de 5 MB, nombre que el servidor acepta), `subir.ts`
  (los tres pasos del contrato), la lista y la zona para soltar archivos.

Pruebas de los módulos puros en `tests/unidad/pantallas-entrega3.test.ts`.

## Decisiones

- **Subida directa al almacenamiento** con `XMLHttpRequest`, que da el progreso;
  el archivo no pasa por el servidor de la app. Se pueden elegir o soltar varios
  archivos: suben uno tras otro y cada uno muestra su resultado.
- **Revisión previa en el navegador** (tipo y tamaño) solo para avisar pronto. El
  servidor vuelve a comprobarlo y además mira los primeros bytes: un `.pdf` que
  no es PDF se rechaza al confirmar.
- **Descarga:** la URL vale un minuto, así que se pide al pulsar «Descargar».
- **Fecha de hoy** calculada en el servidor (Colombia) y pasada a la lista, para
  que el servidor y el navegador digan lo mismo.
- **El aviso por correo** se anuncia en la fila solo mientras puede salir; si ya
  salió, «Aviso enviado».
- **Sin vista previa** de los archivos: la URL firmada descarga como adjunto. La
  «vista previa» de la maqueta queda para más adelante.

## Prueba con sesión real (2026-12-16)

En la cuenta de Juan, con datos ficticios que se borraron al terminar: un proyecto
de prueba; subida de un PDF y de un PNG al bucket de Neon desde el navegador, con
progreso; rechazo de un `.pdf` que era texto (lo rechazó el servidor al confirmar),
de un GIF y de un archivo de más de 5 MB; subida sin registro elegido; borrado de
evidencias; recordatorio creado desde el registro (vuelve a él), otro vencido sin
registro; errores del formulario vacío con foco en el primer campo; «✓ Hecho»,
vista de hechos y edición que conserva la marca; al borrar el proyecto, sus
recordatorios siguieron sin enlace. Ctrl K con las acciones nuevas. Sin errores en
la consola ni en el servidor. A 375 px ninguna pantalla nueva desborda a lo ancho.
El bucket quedó vacío.

No se probó con un clic «Descargar», para no bajar archivos en el equipo; la
descarga firmada se probó en la etapa 3.2 con `npm run evidencias:verificar`.
