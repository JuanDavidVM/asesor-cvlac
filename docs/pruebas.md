# Estrategia de pruebas

**Última actualización:** 2026-12-02 · **147 pruebas** (12 archivos) en verde.

## 1. Niveles

```mermaid
flowchart TB
    M[Recorrido manual en navegador<br/>escritorio y 375 px, datos ficticios]
    I[Integración · Vitest + PostgreSQL<br/>26 pruebas: aislamiento, transacciones, cascadas]
    U[Unidad · Vitest<br/>121 pruebas: validaciones, catálogo, Excel, errores, sesión]
    M --- I --- U
```

| Nivel | Dónde | Qué cubre | Necesita |
|---|---|---|---|
| Unidad | `tests/unidad` | Funciones puras: validaciones, catálogo y estado, lector y escritor de Excel, mapeo de errores, entorno | Nada |
| Integración | `tests/integracion` | Casos de uso contra PostgreSQL real con sesión ficticia: perfil, registros, evidencias, recordatorios, aislamiento entre cuentas | `TEST_DATABASE_URL` local |
| Recorrido | Navegador | Flujos completos en pantalla, móvil, teclado | Servidor local |
| Identidad real | `npm run auth:verificar` | Registro, código, acceso, cierre y recuperación contra Neon | Rama de Neon con Auth |

## 2. Archivos

| Archivo | Pruebas | Tema |
|---|---|---|
| `unidad/auth-errores.test.ts` | 39 | Traducción de errores del servicio de identidad |
| `unidad/auth-validaciones.test.ts` | 17 | Nombre, correo, contraseña y código |
| `unidad/auth-sesion.test.ts` | 6 | Puerto de sesión y correo sin verificar |
| `unidad/excel.test.ts` | 15 | Escritura y lectura de `.xlsx`/`.csv`, detección de columnas, fechas |
| `unidad/registros-catalogo.test.ts` | 14 | Catálogo, faltantes, estado, formatos |
| `unidad/conexion.test.ts` | 11 | Cadenas de conexión y `-pooler` |
| `unidad/entorno.test.ts` | 8 | Esquema de variables de entorno |
| `unidad/perfil-validaciones.test.ts` | 6 | Campos del perfil |
| `unidad/errores.test.ts` | 5 | Forma `Respuesta` |
| `integracion/trayectoria.test.ts` | 13 | Registros, evidencias, recordatorios, importación y aislamiento |
| `integracion/perfil.test.ts` | 10 | Perfil y aislamiento |
| `integracion/base-de-datos.test.ts` | 3 | Conexión y migraciones |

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

En CI solo corren las de unidad, porque no hay base de datos.

## 5. Lo que falta probar

- Recorrido completo con sesión real en Neon después de aplicar `0001_trayectoria`.
- Pruebas automatizadas de interfaz (hoy los recorridos son manuales).
- Revisión de accesibilidad con lector de pantalla.
