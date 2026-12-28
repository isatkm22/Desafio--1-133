import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Desafio 1 a 133",
    short_name: "Desafio 133",
    description: "Controlo do desafio de poupança de 1 a 133 (R$ 8.911,00).",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#020617",
  };
}