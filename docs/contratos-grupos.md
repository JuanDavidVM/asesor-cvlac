# Contratos de grupos, semilleros, seguimiento y administradores

Forma de respuesta y errores: [contratos de identidad](contratos-identidad.md#forma-de-respuesta).
Decisiones: [ADR-0010](adr/0010-seguimiento-con-permiso.md) y [ADR-0011](adr/0011-grupos-desde-gruplac.md).

## Grupos y semilleros · `features/grupos/acciones.ts`

Leer no exige sesión: `investigacionParaMostrar()` (`publico.ts`) los entrega a la
portada y al área privada, y `useInvestigacion()` los da en cualquier pantalla.

| Acción | Quién | Entrada | Notas |
|---|---|---|---|
| `actualizarGrupo` | Administrador | `{ clave }` | Lee GrupLAC. `CONFLICTO` si no responde; no cambia nada |
| `agregarGrupo` | Administrador | `{ enlace, que, pagina? }` | Solo enlaces de GrupLAC y grupos de Unicamacho |
| `retirarGrupo` | Administrador | `{ clave }` | Deja de mostrarse. Agregarlo de nuevo lo devuelve |
| `guardarSemillero` | Administrador | `{ clave?, nombre, facultad, linea, grupo?, folleto? }` | Sin `clave`, lo crea |
| `retirarSemillero` | Administrador | `{ clave }` | |

## Seguimiento · `features/seguimiento/acciones.ts`

| Acción | Quién | Entrada | Devuelve |
|---|---|---|---|
| `compartirAvance` | La propia persona | `{ comparte }` | Fecha del permiso o `null`. Exige tener grupo |
| `listarSeguimiento` | Administrador | | `{ miembros, sinCompartir }` |
| `recordarMiembros` | Administrador | `{ ids, mensaje, dias: 3 o 7 }` | `{ enviados, omitidos }` |

Un identificador de alguien que no comparte se omite, sin decir por qué.

## Administradores · `features/administradores/acciones.ts`

| Acción | Quién | Entrada | Notas |
|---|---|---|---|
| `listarAdministradores` | Administrador | | `fijo` si viene de la base |
| `nombrarAdministrador` | Administrador | `{ correo }` | Cuenta existente y verificada |
| `retirarAdministrador` | Administrador | `{ id }` | `CONFLICTO` si es uno mismo o viene de la base |
