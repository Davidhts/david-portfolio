import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Stage } from "@/components/Stage";
import { BASE } from "@/lib/base";
import { scenes, type Lang } from "@/content/scenes";

type P = { params: Promise<{ lang: string; slug?: string[] }> };

export const generateStaticParams = () => scenes.map((s, i) => ({ slug: i === 0 ? [] : [s.id] }));
export const dynamicParams = false;

const find = (slug?: string[]) => (slug?.length ? scenes.findIndex((s) => s.id === slug[0]) : 0);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const s = scenes[find(slug)];
  if (!s) return {};
  const path = s.id === "inicio" ? "" : `${s.id}/`;
  return {
    title: s.id === "inicio" ? "David" : `${s.name[lang as Lang]} · David`,
    description: s.steps[0].body[lang as Lang],
    alternates: { languages: { es: `${BASE}/es/${path}`, en: `${BASE}/en/${path}` } },
    robots: { index: false }, // quitar al publicar (fase 9)
  };
}

export default async function Page({ params }: P) {
  const { lang, slug } = await params;
  const i = find(slug);
  if (i < 0) notFound();
  return <Stage lang={lang as Lang} initial={i} />;
}
