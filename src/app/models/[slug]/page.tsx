import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { VISION_MODELS } from "@/config/models";
import { ModelShowcase } from "@/components/ModelShowcase";

export function generateStaticParams() {
  return VISION_MODELS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const model = VISION_MODELS.find((m) => m.slug === slug);
  if (!model) return { title: "Model Not Found" };
  return {
    title: `${model.code} — ${model.name}`,
    description: model.description,
  };
}

export default async function ModelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const model = VISION_MODELS.find((m) => m.slug === slug);
  if (!model) notFound();

  return (
    <div className="pt-24">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12 flex items-center justify-between font-tech text-xs text-[#737373]">
        <Link href="/models" className="hover:text-[var(--accent)] uppercase">
          ← ALL MODELS
        </Link>
        <span>
          {model.code} {"//"} {model.name}
        </span>
      </div>
      <h1 className="visually-hidden">
        {model.code} — {model.name}
      </h1>
      <ModelShowcase initialSlug={model.slug} />
    </div>
  );
}
