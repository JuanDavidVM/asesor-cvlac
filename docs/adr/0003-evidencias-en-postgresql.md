# ADR-0003: Evidencias guardadas en PostgreSQL

> **Reemplazada** por [ADR-0009](0009-un-solo-modelo-de-datos.md): los archivos viven en Neon Object Storage.

- **Estado:** Aceptada para la entrega actual
- **Fecha:** 2026-12-02

## Contexto

La arquitectura inicial preveía Neon Object Storage para los soportes. Para esta
entrega hacía falta subir, ver y descargar archivos con la misma garantía de
propiedad que el resto de los datos, sin agregar otro servicio, credenciales ni
enlaces firmados.

## Decisión

El contenido de cada evidencia se guarda en la columna `evidencia.contenido`
(`bytea`), con estas reglas:

- Máximo **4 MB** por archivo (`TAMANO_MAXIMO`).
- Solo PDF, PNG y JPEG, detectados por **firma de bytes**.
- Subida por `POST /api/evidencias` y descarga por `GET /api/evidencias/{id}`,
  ambas con sesión y filtro por propietario.
- Descarga con `Cache-Control: private, no-store` y `nosniff`; `?ver=1` la sirve
  en línea para la vista previa.

## Consecuencias

**Positivas**
- Un solo almacén: las copias de seguridad y las ramas de Neon incluyen los archivos.
- La propiedad se comprueba con la misma consulta que el resto del dominio.
- Borrar una cuenta borra sus archivos en cascada.

**Negativas**
- La base crece con los archivos; el límite de 4 MB lo contiene para el piloto.
- Las listas nunca deben seleccionar `contenido`; solo la descarga lo lee.

## Cuándo revisarla

Si el volumen pasa de unos cientos de MB, o se necesitan archivos mayores, migrar
`contenido` a almacenamiento de objetos y guardar en la tabla solo la clave.
