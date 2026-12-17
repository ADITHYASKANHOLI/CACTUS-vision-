import React from "react";
import type { Metadata } from "next";
import { JoinTeamSection } from "@/components/JoinTeamSection";

export const metadata: Metadata = {
  title: "Join Us",
  description:
    "Apply to contribute to CACTUS VISION in Embedded Systems, ESP32 Development, Computer Vision, Machine Learning, Firmware, or Hardware Design.",
};

export default function JoinUsPage() {
  return (
    <div className="pt-16">
      <div className="border-b border-[#1A1A1A] px-4 sm:px-8 lg:px-12 py-12">
        <div className="mx-auto max-w-[1440px]">
          <div className="font-tech text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            [ 05 // CONTRIBUTOR INTAKE ]
          </div>
          <h1 className="mt-2 font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-[#F2F2ED] uppercase">
            BUILD WITH THE LAB
          </h1>
        </div>
      </div>

      <JoinTeamSection />
    </div>
  );
}
