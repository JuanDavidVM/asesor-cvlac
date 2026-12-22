/**
 * Semilleros de investigación de Unicamacho, de su página oficial (2026-12-22):
 * https://www.uniajc.edu.co/investigacion/semilleros-de-investigaciones/
 *
 * La página los agrupa por facultad, no por grupo. `grupo` solo se llena cuando se
 * pudo comprobar: el folleto nombra al grupo, la línea es una de las que el grupo
 * declara en GrupLAC, o quien lo lidera es integrante activo de un único grupo
 * afín. Los demás quedan en `null` y los asigna un administrador.
 */
export interface Semillero {
  clave: string;
  nombre: string;
  facultad: string;
  linea: string;
  /** Clave del grupo, o `null` si no se sabe. */
  grupo: string | null;
  /** Folleto oficial en PDF. */
  folleto: string | null;
}

export const FACULTADES = ["Ingenierías","Ciencias Empresariales","Educación a Distancia y Virtual","Ciencias Sociales y Humanas","Ciencias Básicas"] as const;

export const SEMILLEROS_BASE: readonly Semillero[] = [
  { clave: "athenia", nombre: "AthenIA", facultad: "Ingenierías", linea: "Inteligencia artificial y computación cognitiva", grupo: null, folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/10/Brochures_Semillero-ATHENIA.pdf" },
  { clave: "select", nombre: "SELECT", facultad: "Ingenierías", linea: "Sistema embebidos y desarrollo de algoritmos", grupo: "inteligo", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/11/Brochures_Semillero-Select_Becario-Investigacio.pdf" },
  { clave: "simec", nombre: "SIMEC", facultad: "Ingenierías", linea: "Sistemas de Control, Automatización y Robótica, Desarrollo de Productos Mecatrónicos", grupo: "inteligo", folleto: "https://www.uniajc.edu.co/empresario/wp-content/uploads/sites/23/2026/03/Brochure_SIMEC_Becario-Investigació.pdf" },
  { clave: "itmedia", nombre: "ITMEDIA", facultad: "Ingenierías", linea: "Desarrollo de Software", grupo: "grintic", folleto: "https://www.uniajc.edu.co/estudiante/wp-content/uploads/sites/20/2026/10/01_FINAL_ITmedia.pdf" },
  { clave: "saido", nombre: "SAIDO", facultad: "Ingenierías", linea: "Automatización, Domótica, Realidad aumentada, Realidad virtual, IOT, Arquitecturas de servicios OTT e IPTV", grupo: "inteligo", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_SAIDO__Becario-Investigació.pdf" },
  { clave: "setias", nombre: "SETIAS", facultad: "Ingenierías", linea: "Procesos ambientales en la sociedad", grupo: null, folleto: "https://www.uniajc.edu.co/egresado/wp-content/uploads/sites/21/2026/04/Brochure_Semillero_SETIAS-comprimido_Becario-Investigació.pdf" },
  { clave: "segestop", nombre: "SEGESTOP", facultad: "Ingenierías", linea: "Gestión de Operaciones, Gestión de la Calidad, Modelos de mejora continua", grupo: "inteligo", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2023/08/Brochure_SEGESTOP.pdf" },
  { clave: "gymarketing", nombre: "GYMARKETING", facultad: "Ciencias Empresariales", linea: "Competitividad y desarrollo personal", grupo: "gices", folleto: "https://www.uniajc.edu.co/egresado/wp-content/uploads/sites/21/2026/04/Brochures_Semillero_GYMARKETING_compressed_Becario-Investigació.pdf" },
  { clave: "sies", nombre: "SIES", facultad: "Ciencias Empresariales", linea: "Responsabilidad social, Prácticas Gerenciales, Competitividad y Desarrollo Regional", grupo: "gices", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_SIES.pdf" },
  { clave: "emfu", nombre: "EMFU", facultad: "Ciencias Empresariales", linea: "Competitividad y desarrollo regional, práctica de emprendimiento, responsabilidad social y sustentabilidad empresarial", grupo: "gices", folleto: "https://www.uniajc.edu.co/estudiante/wp-content/uploads/sites/20/2026/10/01_FINAL_Emfu.pdf" },
  { clave: "gestion-e", nombre: "GESTION-E", facultad: "Ciencias Empresariales", linea: "Prácticas Gerenciales", grupo: "gices", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/03/BROCHURE-GESTION-E-1-comprimido-1.pdf" },
  { clave: "gesco", nombre: "GESCO", facultad: "Ciencias Empresariales", linea: "Prácticas gerenciales, competitividad y desarrollo regional", grupo: "gices", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/11/Brochures_Semillero_Gesco_Becario-Investigacio-1.pdf" },
  { clave: "siap", nombre: "SIAP", facultad: "Educación a Distancia y Virtual", linea: "Tradiciones orales, Manifestaciones Artísticas y Articulación Tradicionales, Arte y Pedagogía", grupo: null, folleto: "https://www.uniajc.edu.co/empresario/wp-content/uploads/sites/23/2026/03/Brochure_SIAP_Becario-Investigació_compressed.pdf" },
  { clave: "health-marketing", nombre: "HEALTH MARKETING", facultad: "Educación a Distancia y Virtual", linea: "Comportamiento del consumidor e investigación de mercados en salud", grupo: "gisap", folleto: "https://www.uniajc.edu.co/estudiante/wp-content/uploads/sites/20/2026/10/01_FINAL_Health-Marketing.pdf" },
  { clave: "selma", nombre: "SELMA", facultad: "Educación a Distancia y Virtual", linea: "Gestión en Salud", grupo: "gisap", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/04/Brochure-Semillero-SELMA_Becario-Investigació.pdf" },
  { clave: "sipi", nombre: "SIPI", facultad: "Educación a Distancia y Virtual", linea: "Innovación y praxis pedagógica, educación y cultura", grupo: "gip", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/11/Brochures_Semillero_SIPI_Becario-Investigacio.pdf" },
  { clave: "ideas", nombre: "IDEAS", facultad: "Educación a Distancia y Virtual", linea: "Hábitos de vida saludables, educación física y entrenamiento deportivo", grupo: null, folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/11/Brochures_Semillero_IDEAS_Becario-Investigacio.pdf" },
  { clave: "siembra", nombre: "SIEMBRA", facultad: "Educación a Distancia y Virtual", linea: "Educación y cultura, inclusión y diversidad", grupo: "gip", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/04/BROCHURE-SIEMBRA.pdf" },
  { clave: "segsst", nombre: "SEGSST", facultad: "Educación a Distancia y Virtual", linea: "Salud pública, gestión de riesgos laborales y gestión ambiental", grupo: "gisap", folleto: "https://www.uniajc.edu.co/estudiante/wp-content/uploads/sites/20/2026/10/01_FINAL_Segsst.pdf" },
  { clave: "sergos", nombre: "SERGOS", facultad: "Educación a Distancia y Virtual", linea: "Salud Pública", grupo: "gisap", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_Sergos.pdf" },
  { clave: "siges", nombre: "SIGES", facultad: "Educación a Distancia y Virtual", linea: "Salud Pública", grupo: "gisap", folleto: "https://www.uniajc.edu.co/egresado/wp-content/uploads/sites/21/2026/05/Brochures_Semillero_SIGES_Becario-Investigació.pdf" },
  { clave: "sitac", nombre: "SITAC", facultad: "Educación a Distancia y Virtual", linea: "Educación y Tecnología", grupo: "gip", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochure_SITAC.pdf" },
  { clave: "nexus", nombre: "NEXUS", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, Cultura y Territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/12/NEXUS-BROCHURE.pdf" },
  { clave: "ecoraices", nombre: "EcoRaíces", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, Cultura y Territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/egresado/wp-content/uploads/sites/21/2026/04/Brochures_Semillero_EcoRaíces_Becario-Investigació.pdf" },
  { clave: "gestando-saberes", nombre: "GESTANDO SABERES", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, Cultura y Territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_GS_Becario-Investigació-comprimido.pdf" },
  { clave: "lumen", nombre: "LUMEN", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, cultura y territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_Lumen-comprimido.pdf" },
  { clave: "alografia", nombre: "ALOGRAFIA", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, Cultura y Territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_Alografía.pdf" },
  { clave: "sicno", nombre: "SICNO", facultad: "Ciencias Sociales y Humanas", linea: "Imagen, Cultura, Territorio", grupo: "anudamientos", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/04/Brochures_Semillero_sicno_Becario-Investigació.pdf" },
  { clave: "appliscience", nombre: "AppliScience", facultad: "Ciencias Básicas", linea: "Herramientas tecnológicas y software para la física aplicada", grupo: "giscba", folleto: "https://www.uniajc.edu.co/wp-content/uploads/2026/05/Brochures_Semillero_APPLISCIENCE_Becario-Investigació.pdf" },
  { clave: "semosima", nombre: "SEMOSIMA", facultad: "Ciencias Básicas", linea: "Simulación y modelación matemática", grupo: null, folleto: "https://www.uniajc.edu.co/egresado/wp-content/uploads/sites/21/2026/05/Brochures_Semillero_G.SEMOSIMA_Becario-Investigació.pdf" },
  { clave: "space-u", nombre: "SPACE-U", facultad: "Ciencias Básicas", linea: "Astronomía, Astrofísica, Análisis de datos, Instrumentación científica", grupo: "giscba", folleto: "https://www.uniajc.edu.co/estudiante/wp-content/uploads/sites/20/2026/05/BROCHURE-SPACE-U.pdf" },
];
