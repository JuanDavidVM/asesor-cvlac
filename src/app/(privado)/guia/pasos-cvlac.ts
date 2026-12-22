/**
 * CvLAC desde cero. Sale de la página pública de CvLAC, del manual del
 * aplicativo y de las preguntas frecuentes de MinCiencias (ver docs/guia-cvlac.md).
 */
const ENTRADA = "scienti.minciencias.gov.co/cvlac/Login";

export type Foco = "enlace" | "boton" | "olvido" | "campos" | "menu" | "adjunto" | "aviso";

export interface Pantalla {
  url: string;
  titulo: string;
  campos?: string[];
  menu?: string;
  casilla?: string;
  boton?: string;
  enlace?: string;
  olvido?: string;
  adjunto?: string;
  aviso?: string;
}

export interface PasoCvlac {
  titulo: string;
  texto: string;
  ojo?: string;
  pantalla: Pantalla | "camino" | "maleta";
  foco?: Foco;
  gesto?: string;
  ir?: { texto: string; href: string };
}

export interface Capitulo {
  clave: string;
  icono: string;
  nombre: string;
  pasos: PasoCvlac[];
}

export const MENU_CVLAC = [
  "Datos generales",
  "Participación en grupos",
  "Actividades de formación",
  "Actividades como evaluador",
  "Proceso de apropiación social del conocimiento (PASC)",
  "Divulgación pública de la ciencia",
  "Circulación de conocimiento especializado",
  "Productos de investigación + Creación",
  "Producción bibliográfica",
  "Producción técnica y tecnológica",
  "Proyectos",
  "Reconocimientos",
] as const;

export const CAPITULOS: Capitulo[] = [
  {
    clave: "que-es",
    icono: "ayuda",
    nombre: "Qué es",
    pasos: [
      {
        titulo: "Tu hoja de vida como investigador",
        texto: "CvLAC es donde MinCiencias mira lo que has hecho. Tu grupo toma de ahí sus productos para la medición.",
        pantalla: "camino",
      },
      {
        titulo: "Ten esto a mano",
        texto: "Tu documento, un correo personal, uno institucional y los soportes de tus productos en PDF.",
        ojo: "CvLAC acepta PDF de hasta 2 MB cada uno.",
        pantalla: "maleta",
        ir: { texto: "Reunir mis soportes", href: "/registros?vista=soportes" },
      },
    ],
  },
  {
    clave: "cuenta",
    icono: "persona",
    nombre: "Crear tu cuenta",
    pasos: [
      {
        titulo: "Busca el enlace de abajo",
        texto: "En la página de entrada, al final, está la opción para quien aún no se ha registrado.",
        pantalla: {
          url: ENTRADA,
          titulo: "Bienvenido a CvLAC",
          campos: ["Nacionalidad *", "Nombres *", "Documento de identificación *", "Contraseña *"],
          olvido: "¿Olvidó su contraseña?",
          enlace: "¿Aún no se ha registrado en CvLAC? Haga click aquí",
        },
        foco: "enlace",
        gesto: "Toca el enlace para registrarse",
        ir: { texto: "Abrir CvLAC", href: "https://scienti.minciencias.gov.co/cvlac/Login/pre_s_login.do" },
      },
      {
        titulo: "Mira si ya tienes uno",
        texto: "CvLAC busca primero con tu documento y tus dos correos. Así no quedas con dos hojas de vida.",
        ojo: "Si aparece tu nombre, ya tienes cuenta: recupera la contraseña.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Buscador de currículos", campos: ["Nacionalidad", "Documento de identificación (*)", "Correo personal (*)", "Correo institucional (*)"], boton: "Buscar" },
        foco: "boton",
        gesto: "Toca Buscar",
      },
      {
        titulo: "Llena tus datos",
        texto: "Lo que lleva asterisco es obligatorio. Lugar de expedición y municipio se eligen en una ventana aparte.",
        ojo: "Escribe tu nombre como quieres que te citen. Aparecerá así en todos tus productos.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Registro de currículo", campos: ["Nombres y apellidos *", "Nombre en citaciones", "País de nacimiento *", "Lugar de expedición: seleccionar"] },
        foco: "campos",
        gesto: "Toca el formulario para llenarlo",
      },
      {
        titulo: "Acepta y guarda tu código",
        texto: "Lee los términos, marca la casilla y toca Aceptar. CvLAC te muestra un código de confirmación.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Términos y condiciones", casilla: "Acepto los términos y condiciones", boton: "Aceptar" },
        foco: "boton",
        gesto: "Toca Aceptar",
      },
    ],
  },
  {
    clave: "entrar",
    icono: "llave",
    nombre: "Entrar",
    pasos: [
      {
        titulo: "Entra con tu documento",
        texto: "Nacionalidad, nombres, documento y contraseña. Según tu nacionalidad, puede pedir también país y fecha de nacimiento.",
        pantalla: { url: ENTRADA, titulo: "Bienvenido a CvLAC", campos: ["Nacionalidad *", "Nombres *", "Documento de identificación *", "Contraseña *"], boton: "Ingresar", olvido: "¿Olvidó su contraseña?" },
        foco: "boton",
        gesto: "Toca Ingresar",
      },
      {
        titulo: "Si olvidaste la contraseña",
        texto: "Toca «¿Olvidó su contraseña?». Llega al correo con el que te registraste.",
        ojo: "Si ya no usas ese correo, escribe a MinCiencias por el formulario PQRDS con un PDF firmado, tu cédula y tu fecha de nacimiento.",
        pantalla: { url: ENTRADA, titulo: "Bienvenido a CvLAC", campos: ["Documento de identificación *", "Contraseña *"], boton: "Ingresar", olvido: "¿Olvidó su contraseña?" },
        foco: "olvido",
        gesto: "Toca «¿Olvidó su contraseña?»",
        ir: { texto: "Escribir a MinCiencias", href: "https://minciencias.gov.co/contact" },
      },
    ],
  },
  {
    clave: "datos",
    icono: "per",
    nombre: "Tus datos",
    pasos: [
      {
        titulo: "Empieza por Datos generales",
        texto: "Ahí van tu formación, experiencia, idiomas, áreas y líneas de investigación.",
        ojo: "Si tu título sigue en curso, deja vacía la fecha de grado.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Datos generales", menu: "Datos generales", campos: ["Formación académica", "Experiencia profesional", "Líneas de investigación", "Idiomas"] },
        foco: "menu",
        gesto: "Toca «Datos generales» en el menú",
        ir: { texto: "Ver mis datos en Trayecta", href: "/perfil" },
      },
    ],
  },
  {
    clave: "producto",
    icono: "art",
    nombre: "Un producto",
    pasos: [
      {
        titulo: "Busca su lugar en el menú",
        texto: "Cada tipo tiene el suyo. Un artículo va en Producción bibliográfica; una ponencia, en Evento científico.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Artículos publicados", menu: "Producción bibliográfica", boton: "Crear" },
        foco: "boton",
        gesto: "Toca Crear",
      },
      {
        titulo: "Llénalo con lo que ya tienes",
        texto: "Trayecta te da cada dato en el mismo orden: lo copias tú o lo llena el asistente.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Nuevo artículo", campos: ["Título *", "Revista *", "Año *", "DOI"] },
        foco: "campos",
        gesto: "Toca el formulario para llenarlo",
        ir: { texto: "Llevar a CvLAC", href: "/copiar" },
      },
      {
        titulo: "Adjunta el soporte y guarda",
        texto: "Algunos formularios piden una certificación en PDF, de máximo 2 MB. Sin ella, el producto no se valida.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Nuevo producto", campos: ["Título *"], adjunto: "Certificación (PDF, 2 MB)", boton: "Guardar" },
        foco: "adjunto",
        gesto: "Toca Adjuntar",
      },
    ],
  },
  {
    clave: "grupo",
    icono: "red",
    nombre: "Tu grupo",
    pasos: [
      {
        titulo: "Acepta la invitación",
        texto: "Quien lidera tu grupo te invita desde GrupLAC. El aviso aparece al entrar a tu CvLAC.",
        ojo: "Si la rechazas, solo pueden invitarte dos veces más.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Notificaciones", aviso: "Un grupo te invita a participar", boton: "Aceptar" },
        foco: "boton",
        gesto: "Toca Aceptar",
      },
      {
        titulo: "Pide que vinculen tus productos",
        texto: "Que esté en tu CvLAC no basta: quien lidera el grupo debe vincular cada producto en GrupLAC, y tú lo confirmas.",
        pantalla: { url: "scienti.minciencias.gov.co/cvlac", titulo: "Notificaciones", aviso: "1 producto por confirmar", boton: "Aceptar" },
        foco: "boton",
        gesto: "Toca Aceptar",
      },
      {
        titulo: "No esperes la convocatoria",
        texto: "CvLAC está abierto todo el año. Reporta cada producto cuando sale y llegarás sin afanes.",
        pantalla: "camino",
        ir: { texto: "Ver mis pendientes", href: "/inicio" },
      },
    ],
  },
];
