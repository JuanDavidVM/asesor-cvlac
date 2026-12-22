import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/ui";
import { DIAS_RESPALDO, VERSION_POLITICA } from "@/features/cuenta/politica";
import { obtenerEntorno } from "@/server/env";

import "./privacidad.css";

export const metadata: Metadata = { title: "Política de tratamiento de datos" };
// El responsable y el contacto vienen del entorno de cada despliegue.
export const dynamic = "force-dynamic";

/**
 * Política de tratamiento de datos personales (Ley 1581 de 2012, Decreto 1377
 * de 2013). Pública: se enlaza desde el registro y desde la autorización. Si
 * cambia lo que se autoriza, hay que subir `VERSION_POLITICA`.
 */
export default function PrivacidadPage() {
  const { RESPONSABLE_DATOS, CONTACTO_DATOS } = obtenerEntorno();
  const contacto = CONTACTO_DATOS ? (
    <a href={`mailto:${CONTACTO_DATOS}`}>{CONTACTO_DATOS}</a>
  ) : (
    <em>pendiente de publicar</em>
  );

  return (
    <main className="politica" id="contenido">
      <Link href="/" className="politica-logo" aria-label="Trayecta, inicio">
        <Logo />
      </Link>
      <h1>Política de tratamiento de datos personales</h1>
      <p className="politica-version">Versión {VERSION_POLITICA}. Trayecta es un proyecto académico en piloto.</p>

      <h2>Quién trata tus datos</h2>
      <p>
        El responsable es el equipo del proyecto Trayecta
        {RESPONSABLE_DATOS ? <>: {RESPONSABLE_DATOS}</> : null}. Trayecta no pertenece a MinCiencias ni se conecta con
        CvLAC: te ayuda a preparar la información que luego cargas tú en CvLAC. Para consultas, reclamos o para ejercer
        tus derechos escribe a {contacto}.
      </p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li>De tu cuenta: nombre, correo y contraseña. La contraseña la guarda cifrada el servicio de identidad; nadie del equipo puede leerla.</li>
        <li>Lo que escribes en la app: perfil académico, grupo de investigación, publicaciones, formación, experiencia, proyectos, idiomas, líneas de investigación y recordatorios.</li>
        <li>Los archivos que subes como evidencia (PDF, JPG o PNG).</li>
        <li>Datos técnicos: la fecha en que autorizaste esta política y un contador de cambios por minuto para frenar abusos.</li>
      </ul>
      <p>
        No pedimos documento de identidad, fecha de nacimiento ni datos sensibles. Te pedimos que no los escribas ni los
        subas en evidencias.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Guardar y organizar tu producción para que la cargues en CvLAC.</li>
        <li>Mostrarte qué le falta a cada registro y avisarte por correo de tus recordatorios.</li>
        <li>Verificar tu correo, proteger tu cuenta y recuperar el servicio si algo falla.</li>
      </ul>
      <p>No vendemos ni cedemos tus datos, y no los usamos para publicidad. Solo tú ves tu información en la app,
        con una excepción que decides tú:
      </p>
      <ul>
        <li>
          Si activas «Compartir mi avance» en tu perfil, quien administra Trayecta ve tu nombre, tu grupo, cuántos
          registros tienes de cada tipo y en cada estado, sus títulos, qué dato les falta y qué te falta para el
          siguiente reconocimiento de MinCiencias, para recordártelo y orientar al grupo. No ve tus
          archivos, tu correo ni lo que escribiste. Lo desactivas cuando quieras y deja de verlo en ese momento.
        </li>
      </ul>

      <h2>Quién nos ayuda a tratarlos</h2>
      <p>
        Usamos estos proveedores como encargados, con servidores en Estados Unidos. Al autorizar aceptas esa transferencia
        internacional:
      </p>
      <ul>
        <li>Neon: base de datos, servicio de identidad y almacenamiento de archivos.</li>
        <li>Vercel: alojamiento de la aplicación.</li>
        <li>Brevo: envío de los correos de verificación y de recordatorios.</li>
        <li>GitHub: copias de seguridad diarias, cifradas antes de salir.</li>
      </ul>
      <p>
        Si pasas un recordatorio a Google u Outlook, el título y la fecha se envían a Google o a Microsoft porque tú lo
        decides; Trayecta no les envía nada más.
      </p>

      <h2 id="bot">El bot de CvLAC</h2>
      <p>
        El botón «Llenar con Trayecta» y la extensión del navegador trabajan en tu computador, en la sesión de CvLAC que
        abres tú. Llevan solo los registros que eliges y sus archivos, de Trayecta a los formularios de CvLAC. No leen ni
        guardan tu contraseña, no presionan Guardar y no envían nada a otros sitios. La lista queda en tu navegador y se
        borra al terminar.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes conocer, actualizar y corregir tus datos, pedir prueba de tu autorización, saber cómo los usamos, revocar la
        autorización, pedir que los borremos y quejarte ante la Superintendencia de Industria y Comercio. Desde la app:
      </p>
      <ul>
        <li>Corregir: en cada pantalla donde los escribiste.</li>
        <li>Ver tu autorización, descargar todos tus datos y borrar tu cuenta: en «Mi cuenta y datos».</li>
      </ul>
      <p>
        Por correo a {contacto}, respondemos las consultas en un máximo de 10 días hábiles y los reclamos en 15 días hábiles,
        como manda la Ley 1581 de 2012.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tengas la cuenta. Al borrarla se borran en ese momento de la base y del almacenamiento. Las copias de
        seguridad cifradas los conservan como mucho {DIAS_RESPALDO} días y después desaparecen.
      </p>

      <h2>Cómo los protegemos</h2>
      <p>
        Conexiones cifradas, contraseñas que no se guardan en claro, archivos privados que solo se descargan con un enlace
        temporal tras comprobar que son tuyos, y copias de seguridad cifradas.
      </p>

      <h2>Cambios en esta política</h2>
      <p>Si cambia lo que autorizas, te lo mostraremos al entrar y te pediremos de nuevo la autorización.</p>

      <p className="politica-pie">
        <Link href="/crear-cuenta">Crear cuenta</Link> · <Link href="/acceso">Ingresar</Link>
      </p>
    </main>
  );
}
