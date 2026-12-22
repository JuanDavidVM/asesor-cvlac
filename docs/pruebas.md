# Estrategia de pruebas

**Última actualización:** 2026-12-22 · **1.140 pruebas** en verde (951 de unidad y 189 de integración, en 49 archivos).

En local, con la base en memoria, falla una: «si otra ejecución tiene el candado, esta no hace nada» (`avisos.test.ts`). Necesita dos conexiones a la vez y esa base solo tiene una; con PostgreSQL real, como en la CI, sí se puede comprobar.

## 1. Niveles

```mermaid
flowchart TB
    M[Recorrido manual en navegador<br/>escritorio y 375 px, datos ficticios]
    I[Integración · Vitest + PostgreSQL<br/>aislamiento, permisos, transacciones, cascadas]
    U[Unidad · Vitest<br/>validaciones, catálogo, Excel, CvLAC, asistente, sesión]
    M --- I --- U
```

| Nivel | Dónde | Qué cubre | Necesita |
|---|---|---|---|
| Unidad | `tests/unidad` | Funciones puras: validaciones, catálogo y estado, lector y escritor de Excel, mapeo de errores, entorno | Nada |
| Integración | `tests/integracion` | Casos de uso contra PostgreSQL real con sesión ficticia: perfil, registros, evidencias, recordatorios, aislamiento entre cuentas | `TEST_DATABASE_URL` local |
| Recorrido | Navegador | Flujos completos en pantalla, móvil, teclado | Servidor local |
| Identidad real | `npm run auth:verificar` | Registro, código, acceso, cierre y recuperación contra Neon | Rama de Neon con Auth |

## 2. Archivos

Un archivo por módulo. Los que conviene conocer:

| Archivo | Tema |
|---|---|
| `unidad/inventario-operaciones.test.ts` | Toda operación exige sesión y respeta el límite, también las nuevas |
| `unidad/grupos.test.ts` | Lectura de GrupLAC, requisitos de MinCiencias y comparación |
| `unidad/cvlac.test.ts` | Lista para CvLAC; botón y extensión al día con su fuente |
| `integracion/registros.test.ts` | La vista única: crear, editar, estados, importar, soportes y aislamiento |
| `integracion/seguimiento.test.ts` | Quien administra solo ve a quien dio permiso, y nada de lo escrito |
| `integracion/administradores.test.ts` | El primero desde la base, con el SQL de la guía; los demás desde la app; nadie se quita solo |
| `integracion/grupos.test.ts` | Solo un administrador cambia grupos y semilleros; si GrupLAC falla, no se pierde nada |
| `integracion/destacados.test.ts` | Rol de administrador en la portada |

## 3. Regla de aislamiento

Cada recurso nuevo lleva una prueba con **dos cuentas ficticias**: lo que crea
la cuenta A no aparece, no se edita, no se vincula y no se descarga desde la
cuenta B, que recibe `NO_ENCONTRADO`.

```mermaid
sequenceDiagram
    participant A as Cuenta A
    participant S as Casos de uso
    participant B as Cuenta B
    A->>S: crearRegistro
    S-->>A: CV-0001
    B->>S: obtenerRegistro(id de A)
    S-->>B: NO_ENCONTRADO
    B->>S: listarRegistros
    S-->>B: []
```

## 4. Cómo correrlas

```
npm test                # unidad; integración si hay TEST_DATABASE_URL
npm run typecheck
npm run build
```

Para la integración en local, `TEST_DATABASE_URL` debe apuntar a un PostgreSQL
local (o a un servidor PGlite en `127.0.0.1`). Las pruebas aplican las
migraciones solas y **se niegan a correr contra un host remoto**. Ver
[Operación](operacion.md#desarrollo-sin-credenciales-de-neon).

La CI corre las de integración contra `postgres:17`.

### Asistentes de CvLAC

`npm run prueba:marcador` y `npm run prueba:extension` abren Edge con una copia simulada de los formularios. Cubren: sin sesión, duplicado, llenado, símbolos que CvLAC daña, PDF de más de 2 MB, integrantes, sesión caída a la mitad, comprobación final y que nadie guarde por la persona.

## 5. Lo que falta probar

- El bot en el CvLAC real.
- La tarea semanal de GrupLAC desde GitHub Actions.
- Recorrido completo con sesión real en Neon después de aplicar `0019` a `0022`.
- Pruebas automatizadas de interfaz (hoy los recorridos son manuales).
- Revisión de accesibilidad con lector de pantalla.
