# Subir la extensión a la tienda de Chrome

Para que agregarla sea un clic. Requisitos leídos en la
[documentación de Chrome](https://developer.chrome.com/docs/webstore/publish) el 2026-12-22.

## Antes

1. **Publica Trayecta primero** ([publicar.md](publicar.md)). La extensión solo habla con la
   dirección con la que se arma, y quien la revisa abrirá `/privacidad`.
2. **Prueba el bot en el CvLAC real** al menos una vez. Es mejor encontrar un error antes
   que en la tienda.
3. **Una cuenta de Google para esto.** Chrome recomienda una aparte, porque su correo no se
   puede cambiar después. Conviene que sea de la institución.

## 1. Preparar los archivos

```
npm run extension:zip -- https://asesor-cvlac.vercel.app
npm run extension:imagenes
```

| Queda en `.salida/` | Para |
|---|---|
| `trayecta-cvlac.zip` | El paquete |
| `tienda/1-el-bot.png`, `2-elige.png`, `3-registros.png` | Capturas, 1280 × 800 |
| `tienda/ficha-440x280.png` | Imagen promocional pequeña |

El icono va dentro del paquete.

## 2. Registrar la cuenta

Entra a la [consola](https://chrome.google.com/webstore/devconsole), acepta el acuerdo y
paga la inscripción, que es una sola vez. La consola muestra el valor. Colombia está entre
los países admitidos.

## 3. Subir

**Add new item**, elige `trayecta-cvlac.zip` y llena las pestañas.

### Store listing

| Campo | Qué poner |
|---|---|
| Category | Tools |
| Language | Español |
| Store icon | `extension/icono.png` |
| Screenshots | Las tres de `.salida/tienda` |
| Small promo tile | `ficha-440x280.png` |

Description:

```
Trayecta para CvLAC llena los formularios de CvLAC con lo que ya tienes en Trayecta, la aplicación para investigadores de Unicamacho.

Cómo funciona
1. En Trayecta eliges qué llevar.
2. Se abre CvLAC y tú inicias sesión.
3. El bot compara con lo que ya tienes, para no repetir, y llena el formulario.
4. Tú revisas y presionas Guardar.

Llena artículos, eventos con sus ponencias y desarrollos web con sus PDF. En los demás tipos te señala el lugar y pone cada dato en el campo que toques.

Lo que no hace
- No pide, ve ni guarda tu contraseña de CvLAC.
- No presiona Guardar.
- No cambia ni borra lo que ya tienes.

Necesitas una cuenta en Trayecta. Esta extensión no pertenece a MinCiencias ni cuenta con su respaldo.
```

### Privacy

Single purpose:

```
Llenar los formularios de CvLAC con los registros que la persona eligió en Trayecta.
```

| Permiso | Justificación |
|---|---|
| `storage` | Guarda en el navegador la lista que la persona eligió, y la borra al terminar |
| `unlimitedStorage` | Esa lista puede llevar varios PDF de hasta 2 MB |
| `scripting` | Al instalarla, funciona en las pestañas de Trayecta y CvLAC que ya estaban abiertas, sin recargarlas |
| `declarativeNetRequestWithHostAccess` | Pasa a https las páginas de CvLAC que abren en http |
| Host permission | `scienti.minciencias.gov.co`: mostrar el bot y llenar los formularios. La dirección de Trayecta: recibir lo elegido y devolver qué quedó |
| Remote code | No. Todo el código va en el paquete |

Data usage: marca **Personally identifiable information** (los registros llevan nombres de
autores) y **Website content** (lee los listados de CvLAC para no repetir). Certifica las
tres declaraciones: los datos no se venden, no se usan para otra cosa y no sirven para
decidir créditos.

Privacy policy:

```
https://asesor-cvlac.vercel.app/privacidad#bot
```

### Distribution

**Unlisted**: solo la instala quien tenga el enlace, que es el que da Trayecta. No sale en
las búsquedas. Pasa por la misma revisión que una pública. Región: Colombia, o todas.

### Test instructions

Quien revisa no puede entrar a CvLAC sin una cuenta. Explícalo:

```
The extension works on scienti.minciencias.gov.co/cvlac (Colombia's national researcher CV system), which requires a personal researcher account we cannot share. To test without it:
1. Sign in at https://asesor-cvlac.vercel.app with the test account below.
2. Open "CvLAC", then "Con asistente", and press "Llevar".
3. The CvLAC login page opens and the assistant panel appears at the top right. It never reads the password field and never presses the save button.
```

Agrega ahí una cuenta de prueba de Trayecta con dos o tres registros ficticios, creada solo
para esto. No la escribas en el repositorio.

## 4. Enviar

**Submit for review**. Google avisa por correo al terminar.

## 5. Encender el botón en Trayecta

1. Copia la dirección de la extensión en la tienda.
2. En Vercel, pon `TRAYECTA_EXTENSION_URL` con esa dirección y vuelve a desplegar.

Desde entonces, a quien use Chrome o Edge en computador le sale «Agregar extensión». Un
clic abre la tienda, otro la agrega, y Trayecta la reconoce sin recargar. Ninguna página
puede instalarla por su cuenta: Chrome siempre pide confirmar.

## Versiones nuevas

Sube el número de `version` en `extension/manifest.json`, corre `npm run marcador:armar`,
arma el paquete y súbelo en **Package**. Chrome actualiza a cada persona solo.
