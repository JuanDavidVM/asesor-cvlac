/** La forma más cómoda: el bot arranca solo dentro de CvLAC. Se ofrece antes que el botón. */
export function AgregarExtension({ agregar }: { agregar: () => void }) {
  return (
    <div className="agregar-extension">
      <button type="button" className="btn btn-primario" onClick={agregar}>
        Agregar extensión
      </button>
      <p className="sutil">El bot arranca solo en CvLAC. O arrastra este botón a tu barra:</p>
    </div>
  );
}
