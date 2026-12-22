"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { compararGrupo, type Estadistica } from "@/features/grupos/estadistica";
import { buscarGrupo, type FichaDeGrupo } from "@/features/grupos/grupos";
import type { Semillero } from "@/features/grupos/semilleros";

const Contexto = createContext<{ grupos: FichaDeGrupo[]; semilleros: Semillero[] }>({ grupos: [], semilleros: [] });

/** Grupos y semilleros, leídos una vez por página y compartidos por todas las pantallas. */
export function ProveedorInvestigacion({ grupos, semilleros, children }: { grupos: FichaDeGrupo[]; semilleros: Semillero[]; children: ReactNode }) {
  const valor = useMemo(() => ({ grupos, semilleros }), [grupos, semilleros]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useInvestigacion() {
  const { grupos, semilleros } = useContext(Contexto);
  return useMemo(
    () => ({
      grupos,
      semilleros,
      grupo: (clave: string | null) => buscarGrupo(grupos, clave),
      semillerosDe: (clave: string) => semilleros.filter((x) => x.grupo === clave),
      estadistica: (clave: string | null): Estadistica | null => {
        const g = buscarGrupo(grupos, clave);
        return g ? compararGrupo(g.clave, grupos, Number(g.leido.slice(0, 4))) : null;
      },
    }),
    [grupos, semilleros],
  );
}
