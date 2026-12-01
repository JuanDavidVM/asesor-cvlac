import { config as cargarEnv } from "dotenv";

cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

import { createAuthServer } from "@neon/auth/server";

import { obtenerEntornoAuth } from "@/server/env";

/**
 * Verificación de los flujos reales de identidad contra Neon.
 *
 * POR QUÉ ES UN SCRIPT Y NO UNA PRUEBA AUTOMÁTICA
 *
 * Managed Better Auth es un servicio gestionado: exige una rama de Neon con
 * auth habilitado, así que no se puede ejecutar en CI ni contra una base local.
 * Las pruebas automáticas cubren lo que sí es verificable sin él (validaciones,
 * traducción de errores, puerto de sesión). Este script cubre el resto, y
 * produce evidencia real para el informe de la etapa.
 *
 * Usa `createAuthServer` de `@neon/auth/server`, que acepta un contexto de
 * petición propio. Así se ejercitan los MISMOS métodos del SDK que usan las
 * acciones de servidor, con cookies reales, desde Node. La instancia de Next
 * no sirve aquí porque depende del almacén de cookies de una petición.
 *
 * Las contraseñas no se imprimen nunca. Los códigos de error SÍ se imprimen: es
 * justo lo que hace falta para confirmar la tabla de traducción de
 * `src/server/auth/errores.ts`.
 *
 * Uso:
 *   npm run auth:verificar -- codigos
 *   npm run auth:verificar -- registrar <correo> <contrasena> [nombre]
 *   npm run auth:verificar -- verificar <correo> <codigo>
 *   npm run auth:verificar -- entrar <correo> <contrasena>
 *   npm run auth:verificar -- restablecer-pedir <correo>
 *   npm run auth:verificar -- restablecer <correo> <codigo> <contrasena-nueva>
 */

const ORIGEN = process.env.APP_URL ?? "http://localhost:3000";

/** Tarro de cookies en memoria: vive solo durante esta ejecución. */
function crearTarro() {
  const cookies = new Map<string, string>();
  return {
    comoEncabezado: () =>
      [...cookies.entries()].map(([nombre, valor]) => `${nombre}=${valor}`).join("; "),
    guardar: (nombre: string, valor: string) => {
      if (valor === "" ) cookies.delete(nombre);
      else cookies.set(nombre, valor);
    },
    cantidad: () => cookies.size,
  };
}

function crearAuth() {
  const { baseUrl, cookieSecret } = obtenerEntornoAuth();
  const tarro = crearTarro();

  const auth = createAuthServer({
    baseUrl,
    cookieSecret,
    context: () => ({
      getCookies: () => tarro.comoEncabezado(),
      setCookie: (nombre, valor) => tarro.guardar(nombre, valor),
      getHeader: () => null,
      getOrigin: () => ORIGEN,
      getFramework: () => "script-verificacion",
    }),
  });

  return { auth, tarro };
}

type ErrorSdk = { code?: string; status?: number; message?: string } | null | undefined;

function describirError(error: ErrorSdk): string {
  if (!error) return "sin error";
  return `code=${error.code ?? "(ninguno)"} status=${error.status ?? "?"} message=${error.message ?? "(ninguno)"}`;
}

function ok(texto: string): void {
  console.log(`  OK      ${texto}`);
}

function fallo(texto: string): void {
  console.log(`  FALLO   ${texto}`);
  process.exitCode = 1;
}

function dato(texto: string): void {
  console.log(`          ${texto}`);
}

/** Acceso al cliente de códigos OTP, sin tipos en el paquete. */
function codigoCorreo(auth: unknown) {
  return (auth as {
    emailOtp: {
      sendVerificationOtp(d: { email: string; type: string }): Promise<{ error?: ErrorSdk }>;
      verifyEmail(d: { email: string; otp: string }): Promise<{ error?: ErrorSdk }>;
      resetPassword(d: {
        email: string;
        otp: string;
        password: string;
      }): Promise<{ error?: ErrorSdk }>;
    };
  }).emailOtp;
}

async function registrar(correo: string, contrasena: string, nombre: string): Promise<void> {
  const { auth } = crearAuth();

  console.log(`\n[1] Registro de ${correo}`);
  const alta = await auth.signUp.email({ email: correo, password: contrasena, name: nombre });
  if (alta.error) fallo(`el registro falló: ${describirError(alta.error)}`);
  else ok("cuenta creada; debería llegar un código al correo");

  console.log("\n[2] Inicio de sesión ANTES de verificar (debe ser rechazado)");
  const { auth: auth2 } = crearAuth();
  const intento = await auth2.signIn.email({ email: correo, password: contrasena });
  if (intento.error) {
    ok("rechazado, como se esperaba");
    dato(describirError(intento.error));
  } else {
    fallo("ACEPTÓ el inicio de sesión sin verificar el correo");
    dato("Revisa `require_email_verification` en la configuración de Neon.");
  }

  console.log("\nSiguiente: busca el código en el correo y ejecuta");
  console.log(`  npm run auth:verificar -- verificar ${correo} <codigo>`);
}

async function verificar(correo: string, codigo: string): Promise<void> {
  const { auth, tarro } = crearAuth();

  console.log(`\n[1] Verificación del correo de ${correo}`);
  const resultado = await codigoCorreo(auth).verifyEmail({ email: correo, otp: codigo });
  if (resultado.error) {
    fallo(`la verificación falló: ${describirError(resultado.error)}`);
    return;
  }
  ok("correo verificado");
  dato(`cookies recibidas: ${tarro.cantidad()}`);

  console.log("\n[2] Sesión tras verificar (auto_sign_in_after_verification)");
  const sesion = await auth.getSession();
  if (sesion.data?.user) {
    ok(`sesión abierta para ${sesion.data.user.email}`);
    dato(`correoVerificado=${sesion.data.user.emailVerified} id=${sesion.data.user.id}`);
  } else {
    fallo("no hay sesión tras verificar");
    dato(describirError(sesion.error));
  }

  console.log("\n[3] Cierre de sesión");
  const cierre = await auth.signOut();
  if (cierre.error) fallo(`el cierre falló: ${describirError(cierre.error)}`);
  else ok("sesión cerrada");

  console.log("\n[4] Sesión después de cerrar (debe estar vacía)");
  const despues = await auth.getSession();
  if (despues.data?.user) fallo("SIGUE habiendo sesión tras cerrarla");
  else ok("sin sesión, como se esperaba");
}

async function entrar(correo: string, contrasena: string): Promise<void> {
  const { auth, tarro } = crearAuth();

  console.log(`\n[1] Inicio de sesión de ${correo}`);
  const acceso = await auth.signIn.email({ email: correo, password: contrasena });
  if (acceso.error) {
    fallo(`el inicio falló: ${describirError(acceso.error)}`);
    return;
  }
  ok("credenciales aceptadas");
  dato(`cookies recibidas: ${tarro.cantidad()}`);

  console.log("\n[2] Lectura de la sesión en servidor");
  const sesion = await auth.getSession();
  if (sesion.data?.user) {
    ok(`sesión válida para ${sesion.data.user.email}`);
    dato(`id=${sesion.data.user.id} nombre=${sesion.data.user.name}`);
    dato("Ese id es el que usarán las claves foráneas como propietario.");
  } else {
    fallo("no se pudo leer la sesión tras iniciar");
  }

  console.log("\n[3] Cierre de sesión y comprobación");
  await auth.signOut();
  const despues = await auth.getSession();
  if (despues.data?.user) fallo("SIGUE habiendo sesión tras cerrarla");
  else ok("sesión invalidada");
}

async function pedirRestablecimiento(correo: string): Promise<void> {
  const { auth } = crearAuth();
  console.log(`\n[1] Solicitud de código de restablecimiento para ${correo}`);
  const resultado = await codigoCorreo(auth).sendVerificationOtp({
    email: correo,
    type: "forget-password",
  });
  if (resultado.error) {
    fallo(`la solicitud falló: ${describirError(resultado.error)}`);
  } else {
    ok("código solicitado; debería llegar al correo");
    console.log("\nSiguiente:");
    console.log(`  npm run auth:verificar -- restablecer ${correo} <codigo> <contrasena-nueva>`);
  }
}

async function restablecer(correo: string, codigo: string, nueva: string): Promise<void> {
  const { auth } = crearAuth();

  console.log(`\n[1] Restablecimiento de contraseña de ${correo}`);
  const resultado = await codigoCorreo(auth).resetPassword({
    email: correo,
    otp: codigo,
    password: nueva,
  });
  if (resultado.error) {
    fallo(`el restablecimiento falló: ${describirError(resultado.error)}`);
    return;
  }
  ok("contraseña cambiada");

  console.log("\n[2] Inicio de sesión con la contraseña nueva");
  const { auth: auth2 } = crearAuth();
  const acceso = await auth2.signIn.email({ email: correo, password: nueva });
  if (acceso.error) fallo(`no se pudo entrar con la nueva: ${describirError(acceso.error)}`);
  else ok("la contraseña nueva funciona");
  await auth2.signOut();
}

/**
 * Provoca fallos conocidos e imprime el código REAL de cada uno.
 *
 * Es la comprobación de la tabla de traducción de errores: esos códigos los
 * emite el servicio remoto, no el paquete, así que no hay otra forma de
 * confirmarlos. Si alguno no coincide con la tabla, hay que corregirla.
 */
async function codigos(): Promise<void> {
  const inexistente = `no-existe-${Date.now()}@ejemplo.test`;

  console.log("\nCódigos de error reales del servicio");
  console.log("Compáralos con MENSAJES en src/server/auth/errores.ts\n");

  const casos: Array<[string, () => Promise<{ error?: ErrorSdk }>]> = [
    [
      "inicio de sesión con cuenta inexistente",
      async () => {
        const { auth } = crearAuth();
        return auth.signIn.email({ email: inexistente, password: "cualquiera-larga-123" });
      },
    ],
    [
      "registro con un correo mal formado",
      async () => {
        const { auth } = crearAuth();
        return auth.signUp.email({ email: "no-es-correo", password: "cualquiera-larga-123", name: "X" });
      },
    ],
    [
      "registro con contraseña muy corta",
      async () => {
        const { auth } = crearAuth();
        return auth.signUp.email({ email: `corta-${Date.now()}@ejemplo.test`, password: "a", name: "X" });
      },
    ],
    [
      "verificación con un código inválido",
      async () => {
        const { auth } = crearAuth();
        return codigoCorreo(auth).verifyEmail({ email: inexistente, otp: "000000" });
      },
    ],
    [
      "restablecimiento con un código inválido",
      async () => {
        const { auth } = crearAuth();
        return codigoCorreo(auth).resetPassword({
          email: inexistente,
          otp: "000000",
          password: "otra-contrasena-larga",
        });
      },
    ],
  ];

  for (const [descripcion, ejecutar] of casos) {
    try {
      const { error } = await ejecutar();
      console.log(`  ${descripcion}`);
      console.log(`    ${describirError(error)}`);
    } catch (error) {
      console.log(`  ${descripcion}`);
      console.log(`    excepción: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log("\nNota: solicitar un código de restablecimiento para una cuenta");
  console.log("inexistente puede responder correctamente a propósito, para no");
  console.log("revelar qué correos están registrados.");
}

async function main(): Promise<void> {
  const [comando, ...resto] = process.argv.slice(2);

  const faltan = (cantidad: number, uso: string): boolean => {
    if (resto.length < cantidad) {
      console.error(`Faltan argumentos. Uso: npm run auth:verificar -- ${uso}`);
      process.exitCode = 1;
      return true;
    }
    return false;
  };

  switch (comando) {
    case "codigos":
      return codigos();
    case "registrar":
      if (faltan(2, "registrar <correo> <contrasena> [nombre]")) return;
      return registrar(resto[0] as string, resto[1] as string, resto[2] ?? "Investigador de prueba");
    case "verificar":
      if (faltan(2, "verificar <correo> <codigo>")) return;
      return verificar(resto[0] as string, resto[1] as string);
    case "entrar":
      if (faltan(2, "entrar <correo> <contrasena>")) return;
      return entrar(resto[0] as string, resto[1] as string);
    case "restablecer-pedir":
      if (faltan(1, "restablecer-pedir <correo>")) return;
      return pedirRestablecimiento(resto[0] as string);
    case "restablecer":
      if (faltan(3, "restablecer <correo> <codigo> <contrasena-nueva>")) return;
      return restablecer(resto[0] as string, resto[1] as string, resto[2] as string);
    default:
      console.error(
        "Comandos: codigos | registrar | verificar | entrar | restablecer-pedir | restablecer",
      );
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error("\nError no controlado:", error instanceof Error ? error.message : error);
  process.exit(1);
});
