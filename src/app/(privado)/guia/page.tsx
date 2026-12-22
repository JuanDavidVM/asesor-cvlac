import type { Metadata } from "next";

import { Temas } from "./temas";

export const metadata: Metadata = { title: "Guía" };

export default async function GuiaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { paso, tema } = await searchParams;
  return (
    <div className="contenedor">
      <Temas key={`${tema}-${paso}`} tema={tema === "cvlac" ? "cvlac" : "trayecta"} paso={paso ?? null} />
    </div>
  );
}
