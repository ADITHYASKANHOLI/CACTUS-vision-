import React from "react";
import type { Metadata } from "next";
import { fetchGitHubTelemetry } from "@/lib/github";
import { OpenSourceSection } from "@/components/OpenSourceSection";

export const metadata: Metadata = {
  title: "Open Source",
  description:
    "Live GitHub repository telemetry, commits, open issues, contributors, and MIT + LFM Open License v1.0 governance for CACTUSvision/CACTUS-VISION.",
};

export const revalidate = 300;

export default async function OpenSourcePage() {
  const telemetry = await fetchGitHubTelemetry();

  return (
    <div className="pt-16">
      <div className="border-b border-[#1A1A1A] px-4 sm:px-8 lg:px-12 py-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="font-tech text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            [ 04 // OPEN SOURCE REPOSITORY ]
          </div>
          <h1 className="mt-2 font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-[#F2F2ED] uppercase">
            TRANSPARENT CODE &amp; TRIALS
          </h1>
        </div>
      </div>

      <OpenSourceSection initialData={telemetry} />
    </div>
  );
}
