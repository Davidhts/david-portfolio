import { createElement, Fragment } from "react";

/** Parte un texto en palabras animables. *esto* sale en cursiva con serifa. */
export function Words({ text, as = "p", className }: { text: string; as?: string; className?: string }) {
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  let n = 0;
  const kids = parts.flatMap((p, i) => {
    const em = p.startsWith("*");
    return p.replace(/\*/g, "").split(/(\s+)/).filter(Boolean).map((w, k) =>
      /^\s+$/.test(w) ? <Fragment key={`${i}-${k}`}> </Fragment> : <span key={`${i}-${k}`} data-word style={{ "--i": n++ } as React.CSSProperties} className={em ? "word em" : "word"}>{w}</span>);
  });
  return createElement(as, { className }, kids);
}
