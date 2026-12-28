import { useRef } from "react";
import type { Tone } from "@/content/scenes";
import { Code } from "./Code";

/** Lo que hay detrás de todo en los proyectos con ambiente propio. Se monta al acercarse, para que llegue ya dibujado. */
export function Backdrop({ tone, near }: { tone?: Tone; near: (Tone | undefined)[] }) {
  const seen = useRef(new Set<Tone>()); near.forEach((t) => t && seen.current.add(t));
  return (
    <div className="backdrop" aria-hidden>
      {seen.current.has("codigo") && <div className="code" data-on={tone === "codigo" || undefined}><Code on={tone === "codigo"} /><div className="veil" /></div>}
      {seen.current.has("perfume") && <div className="scent" data-on={tone === "perfume" || undefined} />}
    </div>
  );
}
