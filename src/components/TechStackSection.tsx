"use client";

import React, { useState } from "react";
import { ExternalLink } from "lucide-react";
import LogoLoop, { type LogoLoopItem } from "@/components/LogoLoop";
import { soundEngine } from "@/lib/audio";

interface TechDetail {
  code: string;
  label: string;
  href: string;
  hoverColor: string;
  role: string;
}

const TECH_DETAILS: TechDetail[] = [
  {
    code: "ESP",
    label: "Espressif",
    href: "https://developer.espressif.com/",
    hoverColor: "#E7352C",
    role: "Silicon vendor platform and open-source RTOS/peripheral hardware documentation used for ESP32-S3 bring-up.",
  },
  {
    code: "S3",
    label: "ESP32-S3",
    href: "https://www.espressif.com/en/products/socs/esp32-s3",
    hoverColor: "#B6FF35",
    role: "Dual-core LX7 microcontroller target with 16 MB SPI Flash, 8 MB Octal PSRAM, and camera DVP DMA.",
  },
  {
    code: "IDF",
    label: "ESP-IDF",
    href: "https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/",
    hoverColor: "#FF6B5B",
    role: "Official v5.5.6 build toolchain, Wi-Fi SoftAP networking stack, heap allocator, and CMake component manager.",
  },
  {
    code: "C++",
    label: "C / C++",
    href: "https://isocpp.org/",
    hoverColor: "#4D9DE0",
    role: "Core on-device firmware, fixed-stride BF16 patch projection (lfm_project), and pedestrian detector wrapper.",
  },
  {
    code: "PY",
    label: "Python",
    href: "https://docs.python.org/3/",
    hoverColor: "#FFD43B",
    role: "Host-side reference extraction, BF16 tolerance tests, and esptool UART flashing orchestration.",
  },
  {
    code: "GIT",
    label: "GitHub",
    href: "https://github.com/CACTUSvision/CACTUS-VISION",
    hoverColor: "#F5F5F5",
    role: "Open-source issue tracking, hardware handover logs, MIT codebase, and versioned firmware releases.",
  },
  {
    code: "LFM",
    label: "Liquid AI",
    href: "https://huggingface.co/LiquidAI/LFM2-VL-450M",
    hoverColor: "#B6FF35",
    role: "Upstream LFM2-VL-450M checkpoint whose 1.18 MB 16×16 patch projection layer Sprout evaluates on-MCU.",
  },
  {
    code: "DL",
    label: "ESP-DL",
    href: "https://github.com/espressif/esp-dl",
    hoverColor: "#4ADE80",
    role: "Vectorized neural network runtime backing Espressif's ESPDet-Pico pedestrian detection component.",
  },
];

function TechGlyph({
  code,
  label,
  active,
  hoverColor,
}: {
  code: string;
  label: string;
  active: boolean;
  hoverColor: string;
}) {
  return (
    <div
      className="inline-flex items-center gap-2.5 px-3 py-1.5 transition-all duration-200"
      style={
        active
          ? {
              color: hoverColor,
              filter: "drop-shadow(0 0 10px rgba(245,245,245,0.22))",
            }
          : {
              color: "#D4D4D4",
              filter: "drop-shadow(0 1px 0 rgba(255,255,255,0.08))",
            }
      }
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={`silver-${code}`} x1="0" y1="0" x2="26" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F5F5" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#858585" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#D4D4D4" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="24"
          height="24"
          rx="3"
          stroke={active ? "currentColor" : `url(#silver-${code})`}
          strokeWidth="1.35"
        />
        <text
          x="13"
          y="16.5"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="monospace"
          fontSize="9"
          fontWeight="700"
        >
          {code}
        </text>
      </svg>
      <span className="font-tech text-xs sm:text-sm tracking-[0.1em] uppercase font-medium">
        {label}
      </span>
    </div>
  );
}

export function TechStackSection() {
  const [selectedTech, setSelectedTech] = useState<TechDetail>(TECH_DETAILS[1]);
  const [keyboardFocused, setKeyboardFocused] = useState(false);

  const techLogos: LogoLoopItem[] = TECH_DETAILS.map((t) => ({
    node: (
      <TechGlyph
        code={t.code}
        label={t.label}
        active={selectedTech.code === t.code}
        hoverColor={t.hoverColor}
      />
    ),
    title: t.label,
    ariaLabel: `${t.label} — ${t.role}`,
    href: t.href,
    hoverColor: t.hoverColor,
  }));

  return (
    <section
      aria-labelledby="tech-stack-heading"
      className="relative z-10 border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-22 px-4 sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="font-tech text-[11px] tracking-[0.2em] text-[#858585] uppercase">
              [ TECHNOLOGY STACK ]
            </div>
            <h2
              id="tech-stack-heading"
              className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F5F5F5]"
            >
              Platforms, Toolchains &amp; Upstream Dependencies
            </h2>
          </div>
          <p className="max-w-md font-tech text-[11px] leading-relaxed text-[#858585]">
            Used directly inside CACTUS VISION firmware and tests. Hover or focus to slow
            motion and inspect project role.
          </p>
        </div>

        {/* Seamless borderless horizontal loop with soft silver reflections */}
        <div className="relative border-y border-[#1E1E1E] bg-[#060606]/70 py-6">
          <LogoLoop
            logos={techLogos}
            speed={32}
            hoverSpeed={keyboardFocused ? 0 : 6}
            direction="left"
            logoHeight={30}
            gap={52}
            pauseOnHover={false}
            fadeOut={true}
            fadeOutWidth={0.12}
            scaleOnHover={true}
            muted={0.8}
            labels="none"
            draggable={true}
            renderItem={(item) => {
              const detail = TECH_DETAILS.find((d) => d.label === item.title);
              return (
                <div
                  onMouseEnter={() => {
                    if (detail) {
                      setSelectedTech(detail);
                      soundEngine.playHover();
                    }
                  }}
                  onFocus={() => {
                    setKeyboardFocused(true);
                    if (detail) setSelectedTech(detail);
                  }}
                  onBlur={() => setKeyboardFocused(false)}
                >
                  {item.node}
                </div>
              );
            }}
            ariaLabel="Technologies used by CACTUS VISION"
            className="text-[#D4D4D4]"
          />
        </div>

        {/* Minimal Unboxed Role Inspector */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 font-tech">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-xs">
              <span
                className="inline-block h-2 w-2"
                style={{ backgroundColor: selectedTech.hoverColor }}
              />
              <span className="font-semibold text-[#F5F5F5] uppercase">
                {selectedTech.label}
              </span>
              <span className="text-[10px] tracking-[0.14em] text-[#858585]">
                ROLE IN PROJECT
              </span>
            </div>
            <p className="font-sans-body text-xs sm:text-sm text-[#D4D4D4]">
              {selectedTech.role}
            </p>
          </div>

          <a
            href={selectedTech.href}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor-label="DOCS"
            className="cursor-target shrink-0 green-underline inline-flex items-center gap-2 px-2 py-2 min-h-[44px] text-xs tracking-[0.12em] text-[#D4D4D4] hover:text-[var(--accent)] uppercase transition-colors"
          >
            <span>Official Docs</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
