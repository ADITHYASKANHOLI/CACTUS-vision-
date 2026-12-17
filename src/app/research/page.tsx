import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { RESEARCH_PILLARS } from "@/config/brand";
import { SPROUT_VERIFIED_TRIALS } from "@/config/research";
import { VISION_MODELS } from "@/config/models";
import { ArgusShowcase } from "@/components/ArgusShowcase";

export const metadata: Metadata = {
  title: "Research",
  description:
    "Verified ESP32-S3 hardware trials, LFM2-VL-450M memory feasibility analysis, and experimental optical-infrared research concepts at CACTUS VISION.",
};

export default function ResearchPage() {
  const argus = VISION_MODELS.find((m) => m.slug === "argus");

  return (
    <div className="pt-28 pb-20 px-4 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px] space-y-16">
        {/* Header */}
        <header className="border-b border-[#1A1A1A] pb-8">
          <div className="font-tech text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            [ 02 // LABORATORY RESEARCH DOSSIER ]
          </div>
          <h1 className="mt-3 font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-[#F2F2ED] uppercase leading-[0.98]">
            MEASURED CONSTRAINTS.
            <br />
            <span className="text-[#737373]">HONEST BENCHMARKS.</span>
          </h1>
          <p className="mt-4 max-w-3xl font-tech text-sm leading-relaxed text-[#D4D4CE]">
            Every CACTUS VISION project distinguishes clearly between verified emulator/host
            checks, partial hardware bring-up logs, and unverified open research objectives.
          </p>
        </header>

        {/* Four Core Pillars */}
        <section aria-labelledby="pillars-title" className="space-y-6">
          <h2
            id="pillars-title"
            className="font-tech text-xs tracking-[0.2em] text-[#737373] uppercase"
          >
            RESEARCH AXES
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#1A1A1A] border border-[#1A1A1A]">
            {RESEARCH_PILLARS.map((p) => (
              <div key={p.id} className="bg-[#060606] p-6 space-y-3">
                <div className="font-tech text-xs text-[var(--accent)]">
                  {p.id} {"//"} {p.spec}
                </div>
                <h3 className="font-display text-2xl font-bold text-[#F2F2ED]">{p.title}</h3>
                <p className="font-tech text-xs sm:text-sm text-[#D4D4CE]">{p.subtitle}</p>
                <p className="font-tech text-xs text-[#737373] leading-relaxed">{p.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Memory & Model Port Feasibility */}
        <section id="sprout-docs" aria-labelledby="memory-audit-title" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1A1A] pb-3">
            <h2
              id="memory-audit-title"
              className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F2F2ED]"
            >
              SPROUT MEMORY FEASIBILITY AUDIT (LFM2-VL-450M → ESP32-S3)
            </h2>
            <Link
              href="/documentation"
              data-cursor-label="DOCS"
              className="cursor-target font-tech text-xs text-[var(--accent)] hover:underline uppercase"
            >
              OPEN FLASHING DOCS ↗
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-tech text-xs">
            <div className="lg:col-span-6 border border-[#1A1A1A] bg-[#060606] p-6 space-y-3">
              <div className="text-[var(--accent)] tracking-[0.16em] uppercase">
                WHY THE FULL CHECKPOINT CANNOT RUN ON ESP32-S3
              </div>
              <p className="text-[#D4D4CE] leading-relaxed">
                Inspection of the upstream <code className="text-[#F2F2ED]">LiquidAI/LFM2-VL-450M</code>{" "}
                safetensors header confirms <strong className="text-[#F2F2ED]">351 tensors</strong>{" "}
                totalling <strong className="text-[#F2F2ED]">450,822,656</strong> stored parameters:
              </p>
              <ul className="space-y-1.5 text-[#A8A8A0] list-disc pl-5">
                <li>Vision tower (12-layer SigLIP2): 85,843,200 values</li>
                <li>Multimodal projector: 10,495,488 values</li>
                <li>Language backbone (16-layer LFM2): 354,483,968 values</li>
              </ul>
              <p className="text-[#737373] leading-relaxed">
                Even idealized densely packed 4-bit storage requires <strong className="text-[#F2F2ED]">214.97 MiB</strong>{" "}
                (and 1-bit requires <strong className="text-[#F2F2ED]">53.74 MiB</strong> before
                activations, tokenizer, and runtime). An ESP32-S3 N16R8 provides 16 MiB flash and 8
                MiB PSRAM.
              </p>
            </div>

            <div className="lg:col-span-6 border border-[#1A1A1A] bg-[#060606] p-6 space-y-3">
              <div className="text-[var(--accent)] tracking-[0.16em] uppercase">
                WHAT ACTUALLY RUNS IN THE 3.11 MB FIRMWARE
              </div>
              <p className="text-[#D4D4CE] leading-relaxed">
                Sprout extracts strictly the first learned affine projection layer (
                <code className="text-[#F2F2ED]">patch_embedding.bias</code> +{" "}
                <code className="text-[#F2F2ED]">patch_embedding.weight</code>) into{" "}
                <code className="text-[var(--accent)]">main/projection.bin</code> (
                <strong className="text-[#F2F2ED]">1,181,184 bytes</strong>, BF16, SHA-256{" "}
                <code className="text-[#A8A8A0]">ab25d685...</code>).
              </p>
              <p className="text-[#737373] leading-relaxed">
                Combined with Espressif&apos;s pretrained <code className="text-[#F2F2ED]">ESPDet-Pico</code>{" "}
                person detector, GC2145 RGB565 DMA capture, and the offline SoftAP dashboard, the
                managed ESP-IDF 5.5.6 build compiles to <strong className="text-[#F2F2ED]">3,108,928 bytes</strong>{" "}
                (~3.11 MB) inside the 3 MiB factory slot.
              </p>
            </div>
          </div>

          {/* Verified Hardware Trials Table */}
          <div className="border border-[#1A1A1A] bg-[#060606] overflow-x-auto">
            <table className="w-full text-left font-tech text-xs">
              <caption className="border-b border-[#1A1A1A] px-5 py-3 text-left text-[10px] tracking-[0.18em] text-[#737373] uppercase">
                VERIFIED HARDWARE &amp; EMULATOR TRIAL RECORD (CACTUS-VISION/DOCS/VERIFIED-TRIALS.MD)
              </caption>
              <thead className="border-b border-[#1A1A1A] bg-[#090908] text-[10px] tracking-[0.16em] text-[#737373] uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">Trial</th>
                  <th scope="col" className="px-5 py-3">Observed Result</th>
                  <th scope="col" className="px-5 py-3">Evidence &amp; Scope</th>
                  <th scope="col" className="px-5 py-3">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]">
                {SPROUT_VERIFIED_TRIALS.map((row) => (
                  <tr key={row.trial} className="align-top">
                    <th scope="row" className="px-5 py-4 font-medium text-[#F2F2ED]">
                      {row.trial}
                    </th>
                    <td className="px-5 py-4 text-[#D4D4CE] leading-relaxed">
                      {row.verifiedResult}
                    </td>
                    <td className="px-5 py-4 text-[#737373]">{row.evidenceScope}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                          row.status === "verified"
                            ? "border-[var(--accent)] text-[var(--accent)]"
                            : row.status === "partial"
                              ? "border-[#FACC15]/70 text-[#FACC15]"
                              : "border-[#52524E] text-[#A8A8A0]"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ARGUS Research Section */}
        {argus && (
          <section id="argus" aria-labelledby="argus-research-title" className="space-y-6 pt-4">
            <div className="border-b border-[#1A1A1A] pb-3">
              <div className="font-tech text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
                MODEL 002 // MULTIMODAL RESEARCH CONCEPT
              </div>
              <h2
                id="argus-research-title"
                className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#F2F2ED] uppercase"
              >
                ARGUS — OPTICAL &amp; INFRARED PERCEPTION
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4 font-tech text-xs sm:text-sm text-[#D4D4CE]">
                <p className="leading-relaxed">{argus.extendedDescription}</p>
                <div className="border-l-2 border-[var(--accent)] bg-[#080807] p-4 text-xs text-[#A8A8A0] leading-relaxed">
                  {argus.caveat}
                </div>
                <Link
                  href="/join-us"
                  data-cursor-label="JOIN"
                  className="cursor-target inline-flex items-center gap-2 border border-[#2C2C28] px-4 py-2.5 min-h-[44px] text-xs tracking-[0.14em] text-[#F2F2ED] hover:border-[var(--accent)] hover:text-[var(--accent)] uppercase"
                >
                  COLLABORATE ON ARGUS RESEARCH ↗
                </Link>
              </div>

              <div className="lg:col-span-7">
                <ArgusShowcase artworkSrc={argus.artworkPath} artworkAlt={argus.artworkAlt} />
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
