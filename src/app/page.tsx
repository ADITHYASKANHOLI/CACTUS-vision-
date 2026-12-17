import { HandheldAd } from "@/components/HandheldAd";
import React from "react";
import { fetchGitHubTelemetry } from "@/lib/github";
import { AsciiEyeHero } from "@/components/AsciiEyeHero";
import { HeroToModelsBridge } from "@/components/HeroToModelsBridge";
import { ModelShowcase } from "@/components/ModelShowcase";
import { ResearchExhibits } from "@/components/ResearchExhibits";
import { TechStackSection } from "@/components/TechStackSection";
import { AboutSection } from "@/components/AboutSection";
import { OpenSourceSection } from "@/components/OpenSourceSection";
import { JoinTeamSection } from "@/components/JoinTeamSection";

export const revalidate = 300;

export default async function HomePage() {
  const githubTelemetry = await fetchGitHubTelemetry();

  return (
    <>
      <AsciiEyeHero />
      <HeroToModelsBridge />
      <ModelShowcase initialGithub={githubTelemetry} />
      <HandheldAd />
      <ResearchExhibits />
      <TechStackSection />
      <AboutSection />
      <OpenSourceSection initialData={githubTelemetry} />
      <JoinTeamSection />
    </>
  );
}
