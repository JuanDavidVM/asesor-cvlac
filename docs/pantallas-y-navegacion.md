# Pantallas y navegación

**Última actualización:** 2026-12-02

Las pantallas siguen la maqueta aprobada (propuesta B, «Trayecta»), que vive en
`docs/diseno` en la rama `feature/maqueta-trayecta`.

## 1. Mapa de navegación

```mermaid
flowchart TD
    R["/"] -->|sin sesión| P[Portada pública]
    R -->|correo sin verificar| VC["/verificar-correo"]
    R -->|con sesión| IN["/inicio"]

    P --> AC["/acceso"]
    P --> CC["/crear-cuenta"]
    CC --> VC
    VC --> IN
    AC --> IN
    AC --> RE["/recuperar"]
    RE --> AC

    subgraph Privado [Área privada · cabecera con pestañas y Ctrl K]
        IN
        RG["/registros"]
        NU["/registros/nuevo"]
        IM["/importar"]
        EV["/evidencias"]
        RC["/recordatorios"]
        TR["/trayectoria"]
        CO["/copiar"]
        GU["/guia"]
        PE["/perfil"]
    end

    IN -->|tarjeta de estado| RG
    IN -->|faltante| RG
    IN --> RC
    IN --> EV
    RG --> NU
    RG --> IM
    RG -->|registro completo| CO
    RG -->|soporte| EV
    TR -->|sin fecha| RG
    GU -->|Registrar tipo| NU
    CO -->|Ya lo pasé| CO
    PE -->|Cerrar sesión| AC
```

Las rutas privadas exigen sesión con `exigirSesionEnRuta()`; sin ella llevan a
`/acceso`. `/panel` es una ruta anterior que redirige a `/inicio`.

## 2. Pantallas

| Ruta | Para qué | Acciones principales |
|---|---|---|
| `/` | Portada pública: qué es Trayecta, cómo funciona, la ruta, Excel, copiar, grupos, preguntas | Crear cuenta, Ingresar |
| `/acceso` | Iniciar sesión | Ingresar, recuperar, crear cuenta |
| `/crear-cuenta` | Registro | Crear mi cuenta |
| `/verificar-correo` | Código de 6 dígitos | Verificar, reenviar código |
| `/recuperar` | Pedir código y elegir contraseña nueva | Enviar código, cambiar contraseña |
| `/inicio` | Resumen: estados, avance por familia, lo que falta, recordatorios, recientes | Ir al faltante exacto, filtrar por estado |
| `/registros` | Lista con búsqueda, familia y estado; cada fila se abre en el sitio | Completar lo que falta, Copiar a CvLAC, Marcar reportado, Eliminar, Exportar a Excel |
| `/registros/nuevo` | Elegir tipo y llenar sus campos | Guardar aunque falten datos |
| `/importar` | Hoja como en Excel con mapeo de columnas | Importar N, Descargar plantilla |
| `/evidencias` | Soportes con vista previa real | Subir, vincular, ver en grande, descargar, eliminar |
| `/recordatorios` | Vencidos, hoy y próximos | Hecho, +7 días, reabrir, eliminar, crear |
| `/trayectoria` | Línea de tiempo y mapa por año | Filtrar por familia y rango, poner fecha |
| `/copiar` | Campo por campo en el orden de CvLAC | Copiar, Ya lo pasé a CvLAC, Abrir CvLAC |
| `/guia` | Cinco pasos y catálogo de tipos | Registrar un tipo |
| `/perfil` | Datos del perfil | Guardar, Cerrar sesión |

## 3. Cómo se conectan registro, evidencias y recordatorios

```mermaid
flowchart LR
    RG[Registro] -- faltante «Soporte» --> UP[Subir soporte desde el registro]
    UP --> EV[Evidencia vinculada]
    EV -- cierra --> RC[Recordatorio «soporte»]
    RG -- «Recordármelo en 7 días» --> RC
    RC -- enlace --> RG
    EV -- enlace --> RG
    RG -- sin faltantes --> CO[Copiar a CvLAC]
    CO -- Ya lo pasé --> RP[Reportado]
```

## 4. Reglas de diseño

| Regla | Motivo |
|---|---|
| Azul institucional `#004F9F` para la acción principal | Identidad UNIAJC |
| Tipografía Geist, Geist Mono para códigos, Instrument Serif para acentos | Maqueta aprobada |
| En el área privada: sin degradados ni flechas decorativas en los botones | Pedido explícito del equipo |
| La acción principal depende del estado: «Completar lo que falta» antes de «Copiar a CvLAC» | No llevar a CvLAC algo incompleto |
| Todo indicador es clicable y lleva a la lista filtrada o al campo | Nada «muerto» en pantalla |
| Estados de carga, vacío y error en cada pantalla | Definición de Hecho |
| Sin desplazamiento horizontal a 375 px | Uso en celular |
| Exportar a Excel en verde `#1D6F42` | Reconocible como Excel |

La portada pública (`src/app/_portada`) se portó tal cual de la maqueta,
incluidos sus degradados; sus estilos tienen alcance `.portada` y no afectan al
resto de la app.
