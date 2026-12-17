"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { CactusLogo } from "@/components/CactusLogo";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

const EYE_OPEN_ART = [
  "    .-=====-.    ",
  "  .-'  (@)  '-.  ",
  " '-.  .:::.  .-' ",
  "    '-=====-'    ",
];

const EYE_HALF_ART = [
  "    .-------.    ",
  "  .-'--(o)--'-.  ",
  "    '-------'    ",
];

const EYE_CLOSED_ART = [
  "                 ",
  "   ===========   ",
  "    '-------'    ",
];

/**
 * CACTUS VISION Obsidian Closing Footer.
 * Features the oversized silver light-sweep wordmark and an end-of-page
 * closing ASCII eye that returns to top and re-awakens the hero sensor.
 */
export function Footer() {
  const { setTerminalOpen, scrollToSection, dispatchEyeCommand, reducedMotion } = useLab();
  const [atBottom, setAtBottom] = useState(false);
  const [eyeStage, setEyeStage] = useState<"open" | "half" | "closed">("open");
  const wordmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkScroll = () => {
      const doc = document.documentElement;
      const distToEnd = doc.scrollHeight - (window.scrollY + window.innerHeight);
      setAtBottom(distToEnd <= 220);
    };
    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    return () => window.removeEventListener("scroll", checkScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion || !atBottom) return;
    const t0 = window.setTimeout(() => setEyeStage("open"), 0);
    const t1 = window.setTimeout(() => setEyeStage("half"), 220);
    const t2 = window.setTimeout(() => setEyeStage("closed"), 560);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [atBottom, reducedMotion]);

  const handleReturnTop = () => {
    soundEngine.playClick();
    scrollToSection("home");
    window.setTimeout(() => {
      dispatchEyeCommand("wake");
      dispatchEyeCommand("focus");
    }, 350);
  };

  const resolvedEyeStage: "open" | "half" | "closed" = reducedMotion
    ? atBottom
      ? "closed"
      : "open"
    : atBottom
      ? eyeStage
      : "open";

  const activeArt =
    resolvedEyeStage === "closed"
      ? EYE_CLOSED_ART
      : resolvedEyeStage === "half"
        ? EYE_HALF_ART
        : EYE_OPEN_ART;

  return (
    <footer className="relative z-10 overflow-hidden border-t border-[var(--border)] bg-[#030303] px-4 sm:px-8 lg:px-12 pt-16 pb-10">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#1E1E1E]">
          {/* Brand */}
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-3.5">
              <div className="border border-[#242424] bg-[#090909] p-1.5">
                <CactusLogo size={40} withFrame={true} />
              </div>
              <div>
                <div className="font-display text-lg font-semibold tracking-[0.14em] text-[#F5F5F5]">
                  {BRAND.name}
                </div>
                <div className="font-tech text-[11px] tracking-[0.14em] text-[var(--accent)] uppercase">
                  {BRAND.tagline}
                </div>
              </div>
            </div>

            <p className="max-w-sm font-sans-body text-sm leading-relaxed text-[#858585]">
              {BRAND.secondaryTagline} Independent open-source computer vision research for
              resource-constrained embedded hardware.
            </p>
          </div>

          {/* Models & Lab */}
          <div className="lg:col-span-2 space-y-3 font-tech text-xs">
            <div className="text-[10px] tracking-[0.2em] text-[#858585] uppercase">MODELS</div>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/models/sprout"
                  data-cursor-label="SPROUT"
                  className="cursor-target green-underline text-[#F5F5F5] hover:text-[var(--accent)] py-0.5"
                >
                  SPROUT
                </Link>
              </li>
              <li>
                <Link
                  href="/models/argus"
                  data-cursor-label="ARGUS"
                  className="cursor-target green-underline text-[#F5F5F5] hover:text-[var(--accent)] py-0.5"
                >
                  ARGUS
                </Link>
              </li>
              <li>
                <Link
                  href="/research"
                  data-cursor-label="RESEARCH"
                  className="cursor-target green-underline text-[#858585] hover:text-[#F5F5F5] py-0.5"
                >
                  Research
                </Link>
              </li>
              <li>
                <Link
                  href="/documentation"
                  data-cursor-label="DOCS"
                  className="cursor-target green-underline text-[#858585] hover:text-[#F5F5F5] py-0.5"
                >
                  Documentation
                </Link>
              </li>
            </ul>
          </div>

          {/* Community */}
          <div className="lg:col-span-2 space-y-3 font-tech text-xs">
            <div className="text-[10px] tracking-[0.2em] text-[#858585] uppercase">COMMUNITY</div>
            <ul className="space-y-2.5">
              <li>
                <a
                  href={BRAND.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor-label="GITHUB"
                  className="cursor-target green-underline text-[#F5F5F5] hover:text-[var(--accent)] py-0.5"
                >
                  GitHub ↗
                </a>
              </li>
              <li>
                <Link
                  href="/join-us"
                  data-cursor-label="JOIN"
                  className="cursor-target green-underline text-[#F5F5F5] hover:text-[var(--accent)] py-0.5"
                >
                  Become a Contributor
                </Link>
              </li>
              <li>
                <Link
                  href="/open-source"
                  data-cursor-label="OPEN SOURCE"
                  className="cursor-target green-underline text-[#858585] hover:text-[#F5F5F5] py-0.5"
                >
                  Open Source
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-3 font-tech text-xs">
            <div className="text-[10px] tracking-[0.2em] text-[#858585] uppercase">CONTACT</div>
            <p className="text-[#F5F5F5]">
              <a
                href={`mailto:${BRAND.email}`}
                className="cursor-target green-underline text-[#F5F5F5] hover:text-[var(--accent)] break-all"
              >
                {BRAND.email}
              </a>
            </p>
            <p className="text-[11px] text-[#858585] leading-relaxed">
              MIT License (Sprout code) · LFM Open License v1.0 (extracted projection weights).
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTerminalOpen(true);
              }}
              className="cursor-target green-underline font-tech text-[11px] tracking-[0.14em] text-[var(--accent)] hover:underline uppercase py-1"
            >
              Open Command Palette (⌘K) ↗
            </button>
          </div>
        </div>

        {/* Closing ASCII Eye Returning Visitor to Top Homepage */}
        <div className="py-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-b border-[#181818]">
          <div className="flex items-center gap-3 font-tech text-xs text-[#858585]">
            <span>Copyright {BRAND.copyrightYear} CACTUS VISION</span>
            <pre
              aria-hidden="true"
              className="font-ascii text-[10px] leading-[1.05] text-[var(--accent)] animate-cactus-blink select-none"
            >
{` _|_
|*|*|
 \\|/ `}
            </pre>
          </div>

          <button
            type="button"
            onClick={handleReturnTop}
            aria-label="Return to homepage and reopen the main ASCII eye"
            data-cursor-label="WAKE TOP"
            className="cursor-target group flex items-center gap-3 border border-[#1E1E1E] bg-[#070707] px-4 py-2 text-left transition-colors hover:border-[#D4D4D4]/50"
          >
            <pre
              aria-hidden="true"
              className={`font-ascii text-[10px] leading-[1.1] transition-colors ${
                resolvedEyeStage === "closed"
                  ? "text-[#858585] group-hover:text-[var(--accent)]"
                  : "text-[#D4D4D4]"
              }`}
            >
              {activeArt.join("\n")}
            </pre>
            <div className="font-tech text-[10px] tracking-[0.16em] uppercase">
              <div className="text-[#D4D4D4] group-hover:text-[var(--accent)]">
                {resolvedEyeStage === "closed" ? "SENSOR RESTING // WAKE" : "SENSOR MONITORING"}
              </div>
              <div className="text-[#737373]">CLICK TO REOPEN EYE ↑</div>
            </div>
          </button>

          <div className="font-tech text-[11px] tracking-[0.14em] text-[#858585] uppercase">
            DESIGNED FOR THE EDGE · BUILT BY THE COMMUNITY
          </div>
        </div>

        {/* Oversized Lower Silver Light-Sweep Wordmark */}
        <div
          ref={wordmarkRef}
          onPointerMove={(e) => {
            if (reducedMotion || !wordmarkRef.current) return;
            const rect = wordmarkRef.current.getBoundingClientRect();
            const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
            wordmarkRef.current.style.setProperty("--sweep-pos", `${pct.toFixed(1)}%`);
          }}
          className="pt-8 select-none overflow-hidden text-center"
        >
          <div
            aria-hidden="true"
            className="obsidian-wordmark-sweep font-display font-bold uppercase tracking-[-0.04em] leading-[0.86] whitespace-nowrap"
            style={{ fontSize: "clamp(2.4rem, 11.4vw, 11rem)" }}
          >
            CACTUS VISION
          </div>
        </div>
      </div>
    </footer>
  );
}
