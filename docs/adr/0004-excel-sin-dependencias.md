# ADR-0004: Excel leído en el navegador y sin dependencias

- **Estado:** Aceptada
- **Fecha:** 2026-12-02

## Contexto

La mayoría de investigadores lleva su producción en Excel y la pasa a mano a
CvLAC. Trayecta debe importar esa hoja tal como está y exportar los registros con
formato. Las librerías habituales de hojas de cálculo son pesadas y han tenido
avisos de seguridad.

## Decisión

- `features/excel/libro.ts` implementa un lector y un escritor propios de
  `.xlsx` (ZIP + XML) y un lector de `.csv`. Para descomprimir usa
  `DecompressionStream`, disponible en navegadores y en Node.
- **La importación ocurre en el navegador.** El archivo no se sube: se lee, se
  detectan las columnas (`detectarColumnas`) y solo se envían las filas, en
  lotes de 200, a `importarRegistros`, que valida todo en el servidor.
- La exportación y la plantilla se generan en el servidor
  (`/api/registros/exportar`, `/api/registros/plantilla`).

```mermaid
flowchart LR
    X[[mi-produccion.xlsx]] --> L[leerArchivoDeTabla<br/>navegador]
    L --> D[detectarColumnas]
    D --> U{La persona corrige}
    U --> F[filasImportables]
    F -->|lotes de 200| S[importarRegistros<br/>servidor valida]
    S --> DB[(PostgreSQL)]
```

## Consecuencias

**Positivas**
- Sin dependencias nuevas ni avisos de seguridad heredados.
- El archivo completo nunca sale del equipo; solo viajan los datos elegidos.
- La persona ve la hoja y corrige el mapeo antes de importar.

**Negativas**
- El lector cubre lo que usan las hojas de producción (texto, números, fechas,
  cadenas compartidas). Fórmulas y formatos raros se leen por su valor guardado.
- Mantener el código de ZIP y XML es responsabilidad del equipo; está cubierto
  por `tests/unidad/excel.test.ts`.
