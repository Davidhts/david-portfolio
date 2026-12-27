import { BASE } from "@/lib/base";
// La raíz solo elige idioma según el navegador.
export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `location.replace((navigator.language||"").toLowerCase().startsWith("es")?"${BASE}/es/":"${BASE}/en/")` }} />
      <noscript><a href={`${BASE}/es/`}>Español</a> · <a href={`${BASE}/en/`}>English</a></noscript>
    </>
  );
}
