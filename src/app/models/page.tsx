import React from "react";
import type { Metadata } from "next";
import { ModelShowcase } from "@/components/ModelShowcase";

export const metadata: Metadata = {
  title: "Models",
  description:
    "Modular CACTUS VISION model registry: MODEL 001 — SPROUT (ESP32-S3 embedded computer vision) and MODEL 002 — ARGUS (optical & infrared research concept).",
};

export default function ModelsPage() {
  return (
    <div className="pt-16">
      <div className="border-b border-[#1A1A1A] px-4 sm:px-8 lg:px-12 py-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="font-tech text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            [ 03 // MODEL REGISTRY ]
          </div>
          <h1 className="mt-2 font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-[#F2F2ED] uppercase">
            EDGE VISION ARCHITECTURES
          </h1>
          <p className="mt-3 max-w-2xl font-tech text-sm text-[#A8A8A0]">
            Structured modular registry (`src/config/models.ts`) cataloging verified hardware
            prototypes alongside exploratory multimodal concepts.
          </p>
        </div>
      </div>

      <ModelShowcase />
    </div>
  );
}
