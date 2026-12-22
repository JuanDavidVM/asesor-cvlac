# Proceso de desarrollo de software

Cómo se construye Asesor CvLAC (Trayecta): metodología, ciclo de vida de un
cambio, ramas, revisión, integración continua, migraciones y despliegue.
Complementa el [plan de trabajo](plan-de-trabajo.md), que reparte
responsabilidades, y el [ADR-0001](adr/0001-trunk-based-development.md), que
fija la estrategia de ramas.

**Última actualización:** 2026-12-02

---

## 1. Metodología

Desarrollo **iterativo e incremental** por entregas, con historias de usuario
priorizadas en el [backlog](../BACKLOG.md). Cada entrega produce algo usable y
verificable de punta a punta, no capas sueltas.

| Práctica | Cómo se aplica aquí |
|---|---|
| Historias con criterios de aceptación | `BACKLOG.md`. Una historia se cierra solo si sus criterios se comprueban en pantalla con dos cuentas |
| Diseño antes de código | La maqueta aprobada (propuesta B, `docs/diseno`) fija pantallas, textos y flujos antes de implementarlos |
| Contrato antes de integrar | Backend publica la operación, sus campos y sus errores (`docs/contratos-*.md`). Frontend construye contra ese contrato |
| Integración continua | Cada PR pasa tipos, pruebas, build y revisión de migraciones en GitHub Actions |
| Trunk-Based Development | `main` siempre desplegable. Ramas `feature/*` cortas, integradas por PR |
| Decisiones registradas | Toda decisión que cambia la arquitectura queda en un ADR (`docs/adr`) |

---

## 2. Ciclo de vida de un cambio

```mermaid
flowchart TD
    H[Historia en BACKLOG.md] --> R{¿Lista para empezar?}
    R -- No: faltan criterios, campos o diseño --> H
    R -- Sí --> D[Diseño en la maqueta]
    D --> C[Contrato: campos, validaciones y errores]
    C --> B[Backend: esquema, casos de uso y operaciones]
    C --> F[Frontend: pantallas contra el contrato]
    B --> T[Pruebas de unidad e integración]
    F --> V[Recorrido en navegador con datos ficticios]
    T --> PR[Pull Request a main]
    V --> PR
    PR --> CI[CI: tipos, pruebas, build, db:check]
    CI -- Falla --> B
    CI -- Pasa --> REV[Revisión por la otra persona]
    REV -- Cambios pedidos --> B
    REV -- Aprobado --> M{¿Trae migración?}
    M -- Sí --> AP[Aprobación de Juan y aplicación en Neon]
    M -- No --> MG[Merge a main]
    AP --> MG
    MG --> DOC[Docs y estado del proyecto actualizados]
```

### Definición de Listo (para empezar)

- La historia tiene criterios de aceptación verificables.
- La pantalla existe en la maqueta o el cambio no tiene interfaz.
- Están acordados los campos, las validaciones y los mensajes de error.
- Se sabe si toca el esquema de datos.

### Definición de Hecho (para integrar)

- `npm run typecheck`, `npm test` y `npm run build` pasan en local y en CI.
- Toda operación privada saca al propietario de la sesión, nunca del navegador.
- Hay pruebas de aislamiento entre dos cuentas para cada recurso nuevo.
- La pantalla tiene estados de carga, vacío y error, y funciona a 375 px de ancho.
- Solo datos ficticios en código, pruebas, capturas y documentación.
- La documentación relacionada está al día (contratos, arquitectura, estado).
- Si hay migración: el SQL está revisado y aprobado antes de tocar Neon.

---

## 3. Ramas, commits y Pull Requests

### Ramas

`main` es la única rama de larga vida. El trabajo va en ramas `feature/*`
creadas desde `main`.

El repositorio tiene un **ruleset de GitHub** que exige Pull Request para
cualquier cambio en una rama que ya existe en GitHub. En la práctica:

- Una rama se puede publicar **una sola vez** (`git push -u` la crea).
- Después de publicada no acepta más pushes; la regla responde
  *Changes must be made through a pull request*.
- Un cambio posterior se publica en una rama nueva y se integra con su propio PR.

Por eso conviene **terminar el cambio en local antes de publicar la rama**, y
dejar un solo PR abierto por tema. No se intenta saltar la regla. Si el equipo
quiere poder actualizar ramas `feature/*`, lo ajusta el administrador del
repositorio en *Settings → Rules*.

```mermaid
gitGraph
    commit id: "base"
    branch feature/backend-database-setup
    commit id: "perfil"
    checkout main
    merge feature/backend-database-setup id: "PR #12"
    branch feature/trayecta-app
    commit id: "pantallas"
    checkout main
    merge feature/trayecta-app id: "PR #14"
    branch feature/trayecta-portada
    commit id: "portada"
    checkout main
    merge feature/trayecta-portada id: "PR #15"
```

### Commits

[Conventional Commits](https://www.conventionalcommits.org/) en español:

| Tipo | Uso |
|---|---|
| `feat(ámbito)` | Funcionalidad nueva |
| `fix(ámbito)` | Corrección |
| `docs(ámbito)` | Solo documentación |
| `test(ámbito)` | Solo pruebas |
| `refactor(ámbito)` | Cambio interno sin cambiar comportamiento |
| `chore(ámbito)` | Dependencias, configuración |

Ejemplo: `feat(registros): checklist de campos faltantes por tipo`.

### Pull Requests

La plantilla (`.github/pull_request_template.md`) pide cuatro secciones:
historia y cambio, cómo revisar, datos/permisos/migraciones afectados y
documentación relacionada. Un PR:

- apunta a `main`;
- describe cómo reproducir el cambio paso a paso;
- declara si trae migración y si ya está aprobada;
- no se fusiona con CI en rojo.

```mermaid
sequenceDiagram
    actor Dev as Autor
    participant GH as GitHub
    participant CI as GitHub Actions
    actor Rev as Revisor
    actor J as Juan (Neon)
    Dev->>GH: Publica la rama y abre el PR
    GH->>CI: pull_request a main
    CI-->>GH: Tipos, pruebas, build, db:check
    Rev->>GH: Revisa código, permisos y UX
    alt Trae migración
        Rev->>J: Pide aprobación del SQL
        J-->>GH: Aprueba y aplica en Neon
    end
    Rev->>GH: Aprueba
    Dev->>GH: Merge a main
```

---

## 4. Integración continua

`.github/workflows/ci.yml` corre en cada PR y en cada push a `main`:

```mermaid
flowchart LR
    A[npm ci] --> B[typecheck]
    B --> C[vitest run]
    C --> D[next build]
    D --> E[drizzle-kit check]
```

- Las pruebas de integración se omiten en CI porque no hay `TEST_DATABASE_URL`.
  Se corren en local contra PostgreSQL (ver [Pruebas](pruebas.md)).
- El build usa variables ficticias: no se conecta a ningún servicio.

---

## 5. Migraciones de base de datos

Las migraciones son SQL versionado en `drizzle/migrations`. **Ninguna se aplica
en Neon sin la aprobación de Juan.**

```mermaid
flowchart TD
    S[Cambio en src/server/db/schema] --> G[npm run db:generate]
    G --> R{¿El SQL toca neon_auth?}
    R -- Sí: CREATE, ALTER o DROP --> X[No aplicar. Corregir el esquema]
    R -- No --> L[Aplicar en PostgreSQL local y correr pruebas]
    L --> P[PR con el SQL incluido]
    P --> A{¿Aprobada por Juan?}
    A -- No --> E[Espera. No se aplica en Neon]
    A -- Sí --> N[npm run db:migrate en Neon]
    N --> V[npm run db:verify]
```

El procedimiento detallado está en [Operación](operacion.md#procedimiento-de-migración).
La única mención admitida de `neon_auth` es la clave foránea de
`public.investigador` ([ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md)).

| Migración | Contenido | Estado en Neon |
|---|---|---|
| `0000_perfil_investigador` | `investigador` (perfil) | Aplicada |
| `0001` a `0018` | Publicaciones, trayectoria, recordatorios, evidencias, límites, autorización y productos | Aplicadas |
| `0019_portada_y_marcas` | Tabla `destacado`; columnas `recordatorio.motivo` y `linea_investigacion.reportado_en` | **Pendiente de aprobación** |

---

## 6. Entornos y despliegue

```mermaid
flowchart LR
    subgraph Local
        DEV[next dev :3000] --> PG[(PostgreSQL local o PGlite)]
    end
    subgraph Neon
        AUTH[Managed Better Auth]
        DB[(PostgreSQL 17 · main)]
    end
    subgraph GitHub
        PR[Pull Request] --> CI[Actions]
    end
    DEV -. identidad real solo con credenciales .-> AUTH
    CI --> MAIN[main]
    MAIN --> PROD[Despliegue]
    PROD --> AUTH
    PROD --> DB
```

| Entorno | Base de datos | Identidad | Uso |
|---|---|---|---|
| Local | PostgreSQL local o PGlite | No disponible sin credenciales de Neon | Desarrollo y pruebas de integración |
| CI | Ninguna | Ninguna | Tipos, unidad y build |
| Neon `main` | PostgreSQL 17 | Managed Better Auth | Producción del piloto |

Los secretos viven en `.env.local` (ignorado por git) y en el proveedor de
despliegue. **Nunca** se suben al repositorio.

---

## 7. Gestión de cambios y documentación

| Cuando cambia… | Actualizar |
|---|---|
| Una operación, sus campos o errores | `docs/contratos-*.md` |
| El esquema de datos | `docs/arquitectura.md` (modelo) y la tabla de migraciones de este documento |
| Una decisión de arquitectura | Un ADR nuevo en `docs/adr` |
| Una pantalla o la navegación | `docs/pantallas-y-navegacion.md` |
| El avance de una historia | `BACKLOG.md` y `docs/estado-del-proyecto.md` |

## 8. Reglas que no se negocian

1. El propietario de cada dato sale de la sesión del servidor.
2. Cada consulta filtra por propietario; un recurso ajeno responde «no existe».
3. Sin DDL sobre `neon_auth`.
4. Migraciones en Neon solo con aprobación.
5. Sin secretos en el repositorio. `.env.local` no se sube.
6. Datos ficticios en todo lo que se comparte.
7. No se elude el ruleset de GitHub: todo entra por PR.
