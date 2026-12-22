import Link from "next/link";

import { Logo } from "@/components/ui";

/** Cierre de cada pantalla: a dónde acudir y qué es y qué no es Trayecta. */
export function PieApp() {
  return (
    <footer className="pie-app">
      <div className="contenedor">
        <div className="pie-app-marca">
          <Logo />
          <p>Ordena aquí, reporta en CvLAC. Trayecta no guarda tu contraseña de CvLAC ni cambia nada allá por su cuenta.</p>
        </div>
        <nav aria-label="Ayuda">
          <Link href="/guia?tema=cvlac">Empezar en CvLAC</Link>
          <Link href="/guia">Cómo usar Trayecta</Link>
          <a href="https://minciencias.gov.co/contact" target="_blank" rel="noopener noreferrer">
            Soporte de MinCiencias
          </a>
        </nav>
        <nav aria-label="Plataformas">
          <a href="https://scienti.minciencias.gov.co/cvlac/Login/pre_s_login.do" target="_blank" rel="noopener noreferrer">
            Abrir CvLAC
          </a>
          <a href="https://scienti.minciencias.gov.co/gruplac/" target="_blank" rel="noopener noreferrer">
            Abrir GrupLAC
          </a>
          <a href="https://www.uniajc.edu.co/investigacion/" target="_blank" rel="noopener noreferrer">
            Investigación Unicamacho
          </a>
        </nav>
      </div>
    </footer>
  );
}
