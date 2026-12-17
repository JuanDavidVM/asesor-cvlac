import { z } from "zod";

import { FRASE_BORRADO } from "@/features/cuenta/politica";

/** Casilla de autorización: el formulario envía `on`; un objeto, `true`. */
export const casillaAutorizacion = z.preprocess(
  (valor) => valor === true || valor === "on" || valor === "true",
  z.literal(true, "Para continuar debes autorizar el tratamiento de tus datos."),
);

export const esquemaAutorizacion = z.object({ autoriza: casillaAutorizacion });

/** Borrar la cuenta exige la contraseña y escribir la frase, por si la sesión no es de quien la abrió. */
export const esquemaBorrarCuenta = z.object({
  contrasena: z.string().min(1, "Escribe tu contraseña."),
  confirmacion: z
    .string()
    .trim()
    .refine((v) => v.toUpperCase() === FRASE_BORRADO, `Escribe «${FRASE_BORRADO}» para confirmar.`),
});

export type DatosBorrarCuenta = z.infer<typeof esquemaBorrarCuenta>;
