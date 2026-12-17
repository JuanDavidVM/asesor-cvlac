import { z } from "zod";

import { casillaAutorizacion } from "@/features/cuenta/validaciones";

/**
 * Validaciones de servidor para las operaciones de identidad.
 *
 * Módulo puro: se prueba sin Neon y sin base de datos. El Frontend puede
 * validar lo mismo en el navegador, pero esta es la validación que manda. Toda
 * acción de servidor valida aquí antes de llamar al servicio de identidad.
 *
 * Política de contraseña: longitud mínima de 10 caracteres y sin exigir
 * combinación de mayúsculas, números ni símbolos. Es la recomendación del NIST
 * SP 800-63B: las reglas de composición empujan a contraseñas predecibles
 * ("Clave123!") mientras que la longitud aporta más entropía real. El máximo de
 * 128 evita entradas desproporcionadas.
 */

export const LONGITUD_MINIMA_CONTRASENA = 10;
export const LONGITUD_MAXIMA_CONTRASENA = 128;
/**
 * Rango de dígitos admitido para el código.
 *
 * Deliberadamente un rango y no un número fijo: la longitud la decide Managed
 * Better Auth del lado servidor y no aparece en el paquete, así que fijar 6
 * sería una suposición que rompería en silencio si Neon la cambia. Validamos la
 * forma (solo dígitos, longitud razonable) y dejamos que el servicio decida si
 * el código es correcto.
 */
export const DIGITOS_MINIMOS_CODIGO = 4;
export const DIGITOS_MAXIMOS_CODIGO = 10;

/** Correo normalizado: sin espacios alrededor y en minúsculas. */
const correo = z
  .string()
  .trim()
  .min(1, "El correo es obligatorio.")
  .toLowerCase()
  .pipe(z.email("Escribe un correo válido."));

const contrasena = z
  .string()
  .min(
    LONGITUD_MINIMA_CONTRASENA,
    `La contraseña debe tener al menos ${LONGITUD_MINIMA_CONTRASENA} caracteres.`,
  )
  .max(
    LONGITUD_MAXIMA_CONTRASENA,
    `La contraseña no puede pasar de ${LONGITUD_MAXIMA_CONTRASENA} caracteres.`,
  );

const nombre = z
  .string()
  .trim()
  .min(2, "El nombre debe tener al menos 2 caracteres.")
  .max(120, "El nombre no puede pasar de 120 caracteres.");

/** Código OTP: exactamente 6 dígitos, tolerando espacios al pegar. */
/** Código OTP: solo dígitos, tolerando espacios y guiones al pegarlo. */
const codigo = z
  .string()
  .trim()
  .transform((valor) => valor.replace(/[\s-]+/g, ""))
  .pipe(
    z
      .string()
      .regex(
        new RegExp(`^\\d{${DIGITOS_MINIMOS_CODIGO},${DIGITOS_MAXIMOS_CODIGO}}$`),
        "El código son solo dígitos, tal como llegó al correo.",
      ),
  );

/** Crear la cuenta exige autorizar el tratamiento de datos (Ley 1581): la casilla `autoriza`. */
export const esquemaRegistro = z.object({ nombre, correo, contrasena, autoriza: casillaAutorizacion });

export const esquemaInicioSesion = z.object({
  correo,
  contrasena: z.string().min(1, "La contraseña es obligatoria."),
});

export const esquemaVerificarCorreo = z.object({ correo, codigo });

export const esquemaReenviarCodigo = z.object({ correo });

export const esquemaSolicitarRestablecimiento = z.object({ correo });

/** Comprobar el código de recuperación antes de pedir la contraseña nueva. */
export const esquemaComprobarCodigoRestablecimiento = z.object({ correo, codigo });

export const esquemaRestablecerContrasena = z.object({ correo, codigo, contrasena });

export type DatosRegistro = z.infer<typeof esquemaRegistro>;
export type DatosInicioSesion = z.infer<typeof esquemaInicioSesion>;
export type DatosVerificarCorreo = z.infer<typeof esquemaVerificarCorreo>;
export type DatosReenviarCodigo = z.infer<typeof esquemaReenviarCodigo>;
export type DatosSolicitarRestablecimiento = z.infer<typeof esquemaSolicitarRestablecimiento>;
export type DatosRestablecerContrasena = z.infer<typeof esquemaRestablecerContrasena>;
