export interface Administrador {
  id: string;
  nombre: string;
  correo: string;
  /** Se puso desde la base: solo desde allí se quita. */
  fijo: boolean;
  /** Quién lo nombró, si esa cuenta sigue. */
  nombradoPor: string | null;
  desde: string | null;
  /** Es la persona que está mirando. */
  yo: boolean;
}
