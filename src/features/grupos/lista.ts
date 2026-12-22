/**
 * Los grupos avalados por Unicamacho, con su página y su código en GrupLAC.
 * Módulo puro. Lo que cambia con el tiempo está en `datos.generado.json`.
 */
export interface Grupo {
  clave: string;
  nombre: string;
  /** El nombre completo, si `nombre` es una sigla. */
  completo?: string;
  /** Qué investiga, en una frase. Resumen propio de su reseña institucional. */
  que: string;
  /** Código en GrupLAC. */
  nro: string;
  pagina: string;
}

const PAGINA = "https://www.uniajc.edu.co/investigacion/grupos-de-investigacion/";

export const GRUPOS: readonly Grupo[] = [
  { clave: "anudamientos", nombre: "Anudamientos", que: "Une varias ciencias sociales y humanas para estudiar problemas de la sociedad actual.", nro: "00000000010894", pagina: `${PAGINA}grupo-de-investigacion-anudamientos/` },
  { clave: "gices", nombre: "GICES", completo: "Grupo de Investigación en Ciencias Empresariales y Sociedad", que: "Estudia la contabilidad, la economía, la administración y el mercadeo desde la práctica.", nro: "00000000010860", pagina: `${PAGINA}grupo-de-investigacion-gices/` },
  { clave: "gisap", nombre: "GISAP", completo: "Salud, Ambiente y Productividad", que: "Investiga en salud y biología aplicada, y forma en investigación a estudiantes y docentes.", nro: "00000000013633", pagina: `${PAGINA}grupo-de-investigacion-gisap/` },
  { clave: "grintic", nombre: "GRINTIC", que: "Trabaja en desarrollo de software, inteligencia artificial y cómo las personas usan la tecnología.", nro: "00000000013702", pagina: `${PAGINA}grupo-de-investigacion-grintic/` },
  { clave: "gip", nombre: "GIP", completo: "Grupo de Investigación en Pedagogía", que: "Investiga la pedagogía como ciencia de la educación y cómo se enseña y se aprende.", nro: "00000000013975", pagina: `${PAGINA}grupo-de-investigacion-gip/` },
  { clave: "inteligo", nombre: "INTELIGO", que: "Crea sistemas que perciben su entorno y responden, para la academia y la industria.", nro: "00000000010013", pagina: `${PAGINA}grupo-de-investigacion-inteligo/` },
  { clave: "giscba", nombre: "GISCBa", completo: "Grupo de Investigación y Simulación en Ciencias Básicas y Aplicadas", que: "Usa la simulación y el análisis de datos en las ciencias básicas y en su enseñanza.", nro: "00000000017928", pagina: `${PAGINA}grupo-de-investigacion-giscba/` },
  { clave: "gaya", nombre: "GAYA", que: "Explora la relación entre las personas y los objetos: el arte y la cultura material.", nro: "00000000018224", pagina: `${PAGINA}grupo-de-investigacion-gaya/` },
  { clave: "communitas", nombre: "Communitas Sinergia", completo: "Grupo interinstitucional para la investigación en la formación técnica, tecnológica y universitaria", que: "Reúne instituciones para investigar la educación técnica y tecnológica con sentido social.", nro: "00000000013415", pagina: `${PAGINA}communitas-sinergia/` },
  { clave: "i2s", nombre: "I2S", completo: "Industria Inteligente y Sostenible", que: "Lleva la ingeniería industrial a las necesidades de las empresas y del desarrollo sostenible.", nro: "00000000025484", pagina: "https://www.uniajc.edu.co/grupo-de-investigacion-i2s-industria-inteligente-y-sostenible/" },
];
