# Pantallas y navegación

**Última actualización:** 2026-12-22

Las pantallas siguen la maqueta aprobada (propuesta B, «Trayecta»), que vive en
`docs/diseno` en la rama `feature/maqueta-trayecta`.

## 1. Mapa de navegación

```mermaid
flowchart TD
    R["/"] -->|sin sesión| P[Portada pública]
    R -->|con sesión| IN["/inicio"]
    P --> AC["/acceso"] --> IN
    P --> CC["/crear-cuenta"] --> VC["/verificar-correo"] --> IN
    AC --> RE["/recuperar"] --> AC

    subgraph Privado [Área privada]
        IN
        RG["/registros<br/>lista · línea de tiempo · soportes"]
        NU["/registros/nuevo"]
        IM["/importar"]
        CO["/copiar<br/>copiar · con asistente"]
        GU["/guia<br/>usar Trayecta · CvLAC desde cero"]
        PE["/perfil"]
        PU["/portada<br/>solo administradores"]
        SG["/seguimiento<br/>solo administradores"]
    end

    IN -->|lo siguiente por hacer| RG
    IN -->|listo| CO
    RG -->|completo| CO
    NU -->|guardar| RG
    IM --> RG
    GU -->|agregar un tipo| NU
    PE -->|formación, idiomas, líneas| NU
    PU --> P
    SG -->|recordatorio| IN
```

La barra tiene Inicio, Registros, CvLAC, Guía, «Pregunta o busca» (`Ctrl K`), Agregar y la cuenta. En celular, abajo: Inicio, Registros, Agregar, CvLAC y Cuenta.

Las rutas privadas exigen sesión con `exigirSesionEnRuta()`; sin ella llevan a `/acceso`. Las direcciones anteriores redirigen y conservan sus parámetros:

| Antes | Ahora |
|---|---|
| `/panel` | `/inicio` |
| `/recordatorios` | `/inicio?agenda=1` |
| `/trayectoria` | `/registros?vista=linea` |
| `/publicaciones/…`, `/produccion/…`, `/trayectoria/<categoría>/…` | El registro, la lista o `/registros/nuevo` |
| `/recordatorios/…` | `/inicio?agenda=1` |
| `/evidencias` | `/registros?vista=soportes` |

## 2. Pantallas

| Ruta | Para qué | Acciones principales |
|---|---|---|
| `/` | Portada pública, con eventos y artículos publicados | Crear cuenta, ingresar |
| `/acceso`, `/crear-cuenta`, `/verificar-correo`, `/recuperar` | Entrar y cuidar la cuenta | Una acción por pantalla |
| `/inicio` | Lo siguiente por hacer, agenda de dos semanas, avance por familia, soportes, por año, mi grupo y últimos cambios | Hojear las tareas sin darlas por hechas, ir al campo que falta |
| `/registros` | Lista, línea de tiempo y soportes sobre los mismos datos | Buscar, filtrar, abrir el detalle |
| Detalle de un registro | Datos, lo que falta, soportes, recordatorios, dónde va en CvLAC e historia | Guardar, adjuntar, recordar en la fecha que se elija |
| `/registros/nuevo` | Elegir tipo por familia, por nombre o por lo que se hizo; llenar por pasos con vista previa | Guardar y seguir luego |
| `/importar` | La hoja de Excel con sus columnas reconocidas | Corregir, importar |
| `/copiar` | Un registro a la vez, sus soportes, lo que CvLAC también pregunta y lo ya reportado | Copiar, dejarlo encima de CvLAC, asistente, deshacer |
| `/guia` | Cinco gestos de Trayecta; CvLAC desde cero y mapa de su menú | Tocar cada pantalla dibujada, abrir el manual en PDF |
| `/perfil` | Ficha, formación, mi grupo, identificadores y camino a Junior, Asociado o Sénior | Editar, elegir grupo, compartir mi avance |
| `/seguimiento` | Personas que comparten, grupos y semilleros | Recordar, actualizar desde GrupLAC, agregar y retirar |
| `/portada` | Lo que muestra la portada | Publicar, retirar |

## 3. Todo está conectado

```mermaid
flowchart LR
    G[Guardar algo] --> A[Acción del servidor]
    A --> V["revalidatePath('/', 'layout')"]
    V --> P[La pantalla abierta recibe los datos nuevos]
    V --> B[Volver atrás no muestra una copia vieja]
    P --> C[BroadcastChannel]
    C --> O[Las otras pestañas los piden]
```

- Toda operación que escribe pasa por `refrescando()` (`src/server/refrescar.ts`).
- Las pantallas guardan su lista con `useSincronizado` (`src/components/sincronia.tsx`): se pone al día sin perder lo que se está escribiendo.
- Subir un soporte cierra solo su recordatorio y recalcula el estado del registro.

## 4. Reglas de diseño

| Regla | Motivo |
|---|---|
| Azul institucional `#004F9F` para la acción principal | Identidad UNIAJC |
| Geist para la interfaz e Instrument Serif para titulares; cinco tamaños y dos pesos | Lectura tranquila |
| En el área privada: sin degradados ni flechas decorativas en los botones | Pedido explícito del equipo |
| La acción principal depende del estado: «Completar lo que falta» antes de «Copiar a CvLAC» | No llevar a CvLAC algo incompleto |
| Todo indicador es clicable y lleva a la lista filtrada o al campo | Nada «muerto» en pantalla |
| Estados de carga, vacío y error en cada pantalla | Definición de Hecho |
| Sin desplazamiento horizontal a 320, 360, 414, 768, 1090 y 1440 px | Uso en celular |
| Los avisos de confirmación son propios, no los del navegador | Algunos navegadores los bloquean |
| Exportar a Excel en verde `#1D6F42` | Reconocible como Excel |

Los estilos de la portada tienen alcance `.portada` y no afectan al resto de la app.
