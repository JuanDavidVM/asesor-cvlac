import Link from "next/link";

import { RUTA_POLITICA } from "@/features/cuenta/politica";

/**
 * Casilla de autorización de tratamiento de datos (Ley 1581). Se envía como
 * `autoriza=on`; el servidor la exige igual aunque el navegador la salte.
 */
export function CasillaAutorizacion({ errores }: { errores?: string[] | undefined }) {
  return (
    <div className="casilla-datos">
      <label>
        <input type="checkbox" name="autoriza" required aria-invalid={errores?.length ? true : undefined} aria-describedby={errores?.length ? "error-autoriza" : undefined} />
        <span>
          Autorizo el tratamiento de mis datos personales según la{" "}
          <Link href={RUTA_POLITICA} target="_blank" rel="noopener">
            política de tratamiento de datos
          </Link>
          .
        </span>
      </label>
      {errores?.length ? (
        <p className="error-campo" id="error-autoriza">
          {errores[0]}
        </p>
      ) : null}
    </div>
  );
}
