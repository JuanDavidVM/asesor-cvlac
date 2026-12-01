import { exigirSesionEnRuta } from "@/server/auth/guardia";

/**
 * Recurso privado mínimo.
 *
 * Existe para poder comprobar el criterio de aceptación "acceder a recursos
 * privados únicamente cuando está autenticado". La presentación es del
 * Frontend: este archivo es un marcador que puede reemplazarse por completo
 * mientras conserve la llamada a `exigirSesionEnRuta()`.
 *
 * Vuelve a comprobar la sesión aunque el layout ya lo hiciera: defensa en
 * profundidad, y así la página no depende de que siga existiendo ese layout.
 */
export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const sesion = await exigirSesionEnRuta();

  return (
    <main>
      <h1>Panel</h1>
      <p>Sesión activa de {sesion.nombre}.</p>
    </main>
  );
}
