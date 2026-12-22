# ADR-0005: Catálogo de tipos y estado calculado

> **Reemplazada en parte** por [ADR-0009](0009-un-solo-modelo-de-datos.md): el estado se sigue calculando, pero ya no hay una tabla única ni un catálogo aparte.

- **Estado:** Aceptada
- **Fecha:** 2026-12-02

## Contexto

El backlog separaba publicaciones, formación, proyectos, contribuciones y
experiencia en historias y tablas distintas. CvLAC, en cambio, organiza todo
como tipos de producto con campos propios, y el checklist debe decir qué le
falta a cada uno. Una tabla por categoría multiplicaba migraciones, operaciones
y pantallas casi iguales.

## Decisión

1. **Una sola tabla `registro`** con `tipo` y `campos` (`jsonb`).
2. Los tipos viven en `features/registros/catalogo.ts`: 26 tipos en 5 familias
   (nuevo conocimiento, desarrollo tecnológico, apropiación social, formación y
   perfil CvLAC). Cada tipo declara sus campos, cuáles son requeridos, su formato,
   su ruta en CvLAC y si exige soporte.
3. El servidor valida `campos` contra el catálogo y guarda solo claves conocidas.
4. **El estado no se guarda.** `calcularEstado` lo deriva de los campos, las
   evidencias y la marca de reporte: `pendiente`, `preparado`, `reportado` o
   `actualizar`.

```mermaid
flowchart LR
    C[catalogo.ts<br/>tipos y campos] --> V[validarCampos]
    C --> F[faltantes]
    F --> E[calcularEstado]
    R[(registro.campos)] --> F
    EV[(evidencias)] --> F
    RP[(reportado_en,<br/>cambiado_tras_reporte)] --> E
```

## Consecuencias

**Positivas**
- Agregar un tipo es editar el catálogo, sin migración.
- El estado nunca queda desincronizado con los datos.
- Una sola pantalla de registros, un solo formulario y una sola importación.

**Negativas**
- `jsonb` no impone columnas en la base: la integridad depende de la validación
  del servidor, cubierta por pruebas.
- Cambiar los campos requeridos de un tipo cambia el estado de registros ya
  guardados; es lo esperado, pero conviene anunciarlo.
