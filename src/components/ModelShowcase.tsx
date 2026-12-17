"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  RefreshCw,
} from "lucide-react";
import { VISION_MODELS, type VisionModelConfig } from "@/config/models";
import { SPROUT_API_ENDPOINTS, SPROUT_GPIO_TABLE } from "@/config/research";
import type { GitHubRepoTelemetry } from "@/lib/github";
import dynamic from "next/dynamic";
import { SproutMascot } from "@/components/SproutMascot";
import { ReleaseTimeline } from "@/components/ReleaseTimeline";
import { FirmwareModal } from "@/components/FirmwareModal";
import { LabSpecularButton } from "@/components/LabSpecularButton";

const SproutPipelineVisualizer = dynamic(
  () => import("@/components/SproutPipelineVisualizer").then((m) => m.SproutPipelineVisualizer),
  { ssr: false }
);
const ArgusShowcase = dynamic(
  () => import("@/components/ArgusShowcase").then((m) => m.ArgusShowcase),
  { ssr: false }
);
import DecryptedText from "@/components/DecryptedText";
import CountUp from "@/components/CountUp";
import PixelTransition from "@/components/PixelTransition";
import SpotlightCard from "@/components/SpotlightCard";
import { soundEngine } from "@/lib/audio";

type SproutTabKey = "overview" | "architecture" | "specifications" | "releases" | "installation";
type SproutVisualMode = 0 | 1 | 2;

const SPROUT_VISUAL_MODES: Array<{ id: SproutVisualMode; code: string; label: string }> = [
  { id: 0, code: "01", label: "MASCOT" },
  { id: 1, code: "02", label: "ARCHITECTURE" },
  { id: 2, code: "03", label: "PIPELINE" },
];

const SPROUT_TABS: Array<{ key: SproutTabKey; label: string }> = [
  { key: "overview", label: "OVERVIEW" },
  { key: "architecture", label: "ARCHITECTURE" },
  { key: "specifications", label: "SPECIFICATIONS" },
  { key: "releases", label: "RELEASES" },
  { key: "installation", label: "INSTALLATION" },
];

function SproutArchitectureCard() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060906] p-5 sm:p-6 font-tech text-xs">
      <div className="flex items-center justify-between text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
        <span>HARDWARE ARCHITECTURE {"//"} SPROUT</span>
        <span className="text-[#D4D4D4]">ESP-IDF 5.5.6</span>
      </div>

      <div className="my-auto space-y-2.5 py-4">
        {[
          { step: "01", title: "GC2145 Sensor (PID 0x2145)", detail: "160 × 120 RGB565 via PSRAM DMA" },
          { step: "02", title: "ESPDet-Pico Pedestrian Model", detail: "Local person detector (224 × 224)" },
          { step: "03", title: "16 × 16 Patch Projection", detail: "1.18 MB BF16 → 768 float32 features" },
          { step: "04", title: "Offline SoftAP Dashboard", detail: "http://192.168.4.1/ (/capture.jpg, /frame)" },
        ].map((item) => (
          <div
            key={item.step}
            className="flex items-start gap-3 border-l border-[var(--accent)]/60 bg-[#0A0F0A] px-3 py-2"
          >
            <span className="text-[var(--accent)]">{item.step}</span>
            <div>
              <div className="text-[#F5F5F5] font-medium">{item.title}</div>
              <div className="text-[11px] text-[#858585]">{item.detail}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#858585] uppercase">
        <span>SILICON TARGET // ESP32-S3 N16R8</span>
        <span className="text-[var(--accent)]">CLICK TO CYCLE →</span>
      </div>
    </div>
  );
}

function SproutPipelinePlateCard() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#060906] p-5 sm:p-6 font-tech text-xs">
      <div className="flex items-center justify-between text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
        <span>CAMERA PIPELINE {"//"} ILLUSTRATION</span>
        <span className="text-[#D4D4D4]">3,072 B OUTPUT</span>
      </div>

      <div className="my-auto space-y-3 py-3">
        {[
          { tag: "IN", title: "160 × 120 RGB565 Frame", note: "38,400 B DMA buffer in Octal PSRAM" },
          { tag: "ROI", title: "16 × 16 Centre Patch", note: "256 pixels · 768 normalized channels" },
          { tag: "MAT", title: "Affine BF16 Projection", note: "lfm_project (768 × 768 weight table)" },
          { tag: "OUT", title: "768-D Feature Vector", note: "float out[768] alongside /frame JPEG" },
        ].map((node, idx) => (
          <div key={node.tag} className="relative pl-6">
            {idx < 3 && (
              <span
                aria-hidden="true"
                className="absolute left-[7px] top-4 h-7 w-[1px] bg-[var(--accent)]/40"
              />
            )}
            <span
              aria-hidden="true"
              className="absolute left-0 top-1.5 h-3.5 w-3.5 border border-[var(--accent)] bg-[#030303] flex items-center justify-center text-[7px] text-[var(--accent)]"
            >
              +
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[#F5F5F5] font-medium">{node.title}</span>
              <span className="text-[9px] text-[var(--accent)] tracking-[0.14em]">{node.tag}</span>
            </div>
            <div className="text-[11px] text-[#858585]">{node.note}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#858585] uppercase">
        <span>EXTRACTED FROM LFM2-VL-450M</span>
        <span className="text-[var(--accent)]">CLICK TO CYCLE →</span>
      </div>
    </div>
  );
}

function SproutShowcaseBlock({
  model,
  githubData,
  githubLoading,
  onRefreshGithub,
  onOpenFirmware,
}: {
  model: VisionModelConfig;
  githubData: GitHubRepoTelemetry | null;
  githubLoading: boolean;
  onRefreshGithub: () => void;
  onOpenFirmware: (m: VisionModelConfig) => void;
}) {
  // Maintain two DOM slots inside PixelTransition to cycle seamlessly across all 3 views.
  const [slotState, setSlotState] = useState<{
    first: SproutVisualMode;
    second: SproutVisualMode;
    flipped: boolean;
    shown: SproutVisualMode;
  }>({
    first: 0,
    second: 1,
    flipped: false,
    shown: 0,
  });
  const pendingRafRef = useRef<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<SproutTabKey>("overview");

  useEffect(() => {
    return () => {
      if (pendingRafRef.current) cancelAnimationFrame(pendingRafRef.current);
    };
  }, []);

  const renderVisualSlot = (view: SproutVisualMode) => {
    if (view === 0) {
      return (
        <div
          className="relative flex h-full w-full items-center justify-center p-4"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(182,255,53,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(182,255,53,0.06) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            backgroundColor: "#060906",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 42%, rgba(182,255,53,0.12), transparent 64%)",
            }}
          />
          <SproutMascot imageSrc={model.artworkPath} alt={model.artworkAlt} />
        </div>
      );
    }
    if (view === 1) return <SproutArchitectureCard />;
    return <SproutPipelinePlateCard />;
  };

  const selectVisualView = (target: SproutVisualMode) => {
    if (target === slotState.shown) return;
    soundEngine.playClick();
    if (pendingRafRef.current) cancelAnimationFrame(pendingRafRef.current);

    setSlotState((prev) => ({
      ...prev,
      first: prev.flipped ? target : prev.first,
      second: prev.flipped ? prev.second : target,
    }));

    pendingRafRef.current = requestAnimationFrame(() => {
      setSlotState((prev) => {
        const nextFlipped = !prev.flipped;
        const shown = nextFlipped ? prev.second : prev.first;
        return { ...prev, flipped: nextFlipped, shown };
      });
    });
  };

  const handleCardToggle = () => {
    const nextView = ((slotState.shown + 1) % 3) as SproutVisualMode;
    selectVisualView(nextView);
  };

  return (
    <article
      id="sprout"
      aria-labelledby="sprout-heading"
      className="relative overflow-hidden border-t border-[var(--border)] bg-gradient-to-b from-[#070B07] via-[#040604] to-[#030303] pt-12 sm:pt-16 pb-14 sm:pb-20 space-y-12"
    >
      {/* Subtle dark green silicon ambient illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full opacity-[0.09] blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }}
      />

      {/* Editorial Top Exhibition Row */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Editorial Narrative & Single Specular Action */}
        <div className="lg:col-span-7 space-y-7">
          <div className="flex flex-wrap items-center gap-3 font-tech text-[11px] tracking-[0.16em] uppercase">
            <span className="border border-[var(--accent)]/50 px-2.5 py-1 text-[var(--accent)]">
              {model.code}
            </span>
            <span className="border border-[var(--border)] bg-[#060606] px-2.5 py-1 text-[#D4D4D4]">
              STATUS: {model.status}
            </span>
            {githubData?.latestRelease && (
              <span className="border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2.5 py-1 text-[var(--accent)]">
                LATEST: {githubData.latestRelease.tagName}
              </span>
            )}
          </div>

          <div>
            <h3
              id="sprout-heading"
              className="font-display text-5xl sm:text-7xl font-semibold tracking-[-0.035em] text-[#F5F5F5] uppercase"
            >
              <DecryptedText
                text={model.name}
                animateOn="view"
                sequential={true}
                speed={24}
                maxIterations={6}
                scrambleColor="#B6FF35"
                className="text-[#F5F5F5]"
                encryptedClassName="text-[var(--accent)]"
              />
            </h3>
            <p className="mt-2 font-tech text-xs sm:text-sm tracking-[0.1em] text-[var(--accent)] uppercase">
              {model.shortTagline}
            </p>
          </div>

          <p className="max-w-2xl font-sans-body text-fluid-body text-[#D4D4D4]">
            {model.description}
          </p>

          {/* Primary Action + Secondary Links */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <LabSpecularButton onClick={() => onOpenFirmware(model)}>
              <Download className="h-4 w-4" />
              <span>Download Firmware</span>
            </LabSpecularButton>

            <Link
              href={model.actions.primaryHref}
              data-cursor-label="DOCS"
              className="cursor-target green-underline inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#080808] px-4 py-3 min-h-[46px] font-tech text-xs tracking-[0.12em] text-[#F5F5F5] hover:border-[#D4D4D4] uppercase"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Documentation</span>
            </Link>

            {model.actions.tertiaryHref && (
              <a
                href={model.actions.tertiaryHref}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor-label="REPO"
                className="cursor-target green-underline inline-flex items-center gap-1.5 px-2.5 py-2.5 min-h-[44px] font-tech text-xs tracking-[0.12em] text-[#858585] hover:text-[#F5F5F5] uppercase"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Source Code</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {/* Right 3-Mode Interactive PixelTransition Visual (Mascot / Architecture / Pipeline) */}
        <div className="lg:col-span-5 space-y-3">
          <div
            data-cursor-label="PIXEL VIEW"
            className="cursor-target border border-[var(--border)] bg-[#060906]"
          >
            <PixelTransition
              active={slotState.flipped}
              onActiveChange={() => handleCardToggle()}
              gridSize={14}
              pixelColor="#B6FF35"
              mosaic={0.28}
              pattern="dither"
              pixelAnimation="pop"
              animationStepDuration={0.18}
              trigger="click"
              aspectRatio="100%"
              className="w-full"
              style={{ width: "100%", borderRadius: "2px" }}
              firstContent={renderVisualSlot(slotState.first)}
              secondContent={renderVisualSlot(slotState.second)}
            />
          </div>

          <div
            role="group"
            aria-label="SPROUT visual mode selector"
            className="grid grid-cols-3 gap-2 font-tech"
          >
            {SPROUT_VISUAL_MODES.map((m) => {
              const active = slotState.shown === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectVisualView(m.id)}
                  className={`cursor-target border px-2.5 py-2 min-h-[40px] text-[10px] tracking-[0.12em] uppercase transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                      : "border-[var(--border)] bg-[#080808] text-[#858585] hover:text-[#F5F5F5]"
                  }`}
                >
                  <span className="hidden sm:inline">{m.code} </span>{m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-Width Oversized Specification Strip (zero awkward wrapping) */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] font-tech">
        <div className="py-5 pr-4 sm:px-5">
          <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--accent)] whitespace-nowrap">
            <CountUp to={3.11} decimals={2} suffix=" MB" duration={1.1} />
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            Camera application firmware
          </div>
        </div>

        <div className="py-5 px-4 sm:px-5">
          <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F5F5] whitespace-nowrap">
            <CountUp to={1.18} decimals={2} suffix=" MB" duration={1.1} />
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            Patch projection
          </div>
        </div>

        <div className="py-5 pr-4 sm:px-5">
          <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F5F5] whitespace-nowrap">
            <CountUp to={768} duration={1.2} />
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            Output features
          </div>
        </div>

        <div className="py-5 px-4 sm:px-5">
          <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F5F5] whitespace-nowrap">
            160 × 120
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            Camera frame
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 py-5 sm:px-5">
          <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F5F5] whitespace-nowrap">
            ESP32-S3
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            Processing platform
          </div>
        </div>
      </div>

      {/* Expandable Technical Information Panel with Animated Tabs */}
      <div className="relative z-10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="SPROUT technical documentation tabs"
            className="flex flex-wrap gap-2 font-tech"
          >
            {SPROUT_TABS.map((tab) => {
              const selected = panelOpen && activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    soundEngine.playClick();
                    setPanelOpen(true);
                    setActiveTab(tab.key);
                  }}
                  className={`cursor-target border px-3.5 py-2 min-h-[40px] text-[11px] tracking-[0.14em] uppercase transition-all ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                      : "border-[var(--border)] bg-[#080808] text-[#858585] hover:border-[#D4D4D4] hover:text-[#F5F5F5]"
                  }`}
                >
                  <span className="hidden sm:inline">[ </span>{tab.label}<span className="hidden sm:inline"> ]</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPanelOpen((v) => !v);
            }}
            aria-expanded={panelOpen}
            className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#080808] px-3 py-2 min-h-[40px] font-tech text-[10px] tracking-[0.14em] text-[#858585] hover:text-[#F5F5F5] uppercase"
          >
            {panelOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{panelOpen ? "COLLAPSE PANEL" : "EXPAND SPECS"}</span>
          </button>
        </div>

        {panelOpen && (
          <div
            key={activeTab}
            role="tabpanel"
            className="border-t border-[var(--border)] pt-6 animate-[mobile-menu-in_0.22s_ease_forwards]"
          >
            {activeTab === "overview" && (
              <div className="space-y-5 font-tech">
                <p className="max-w-4xl font-sans-body text-sm text-[#D4D4D4] leading-relaxed">
                  {model.extendedDescription}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      title: "GC2145 160 × 120 RGB565",
                      body: "Direct PSRAM DMA frame acquisition (PID 0x2145 @ SCCB 0x3c) without external capture servers.",
                    },
                    {
                      title: "ESPDet-Pico Person Detection",
                      body: "Espressif pretrained pedestrian detector (224 × 224 input) serving bounding boxes & confidence scores.",
                    },
                    {
                      title: "1.18 MB Patch Projection",
                      body: "Extracted BF16 patch_embedding (16 × 16 → 768 features) verified in QEMU (max error 3.93391e-6).",
                    },
                    {
                      title: "Offline Camera Dashboard",
                      body: "Self-hosted WPA2 SoftAP (192.168.4.1) exposing /capture.jpg, /people.jpg, and /frame.",
                    },
                  ].map((feat) => (
                    <SpotlightCard
                      key={feat.title}
                      theme="dark"
                      spotlightColor="#B6FF35"
                      intensity={0.09}
                      borderGlow={0.45}
                      grain={0.06}
                      style={{ borderRadius: "6px", backgroundColor: "#090909" }}
                      className="cursor-target border border-[var(--border)] !p-4"
                      data-cursor-label="FEATURE"
                    >
                      <div className="text-xs font-medium text-[#F5F5F5]">{feat.title}</div>
                      <p className="mt-1.5 font-sans-body text-xs text-[#858585] leading-relaxed">
                        {feat.body}
                      </p>
                    </SpotlightCard>
                  ))}
                </div>
                <div className="border-l-2 border-[var(--accent)]/60 bg-[#070707] px-4 py-3 text-xs text-[#858585]">
                  {model.caveat}
                </div>
              </div>
            )}

            {activeTab === "architecture" && <SproutPipelineVisualizer />}

            {activeTab === "specifications" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-tech text-xs">
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                    HARDWARE &amp; FIRMWARE SPECIFICATIONS
                  </div>
                  <div className="border border-[var(--border)] divide-y divide-[#1A1A1A] bg-[#060606]">
                    {model.specs.map((s) => (
                      <div key={s.label} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="text-[#858585]">{s.label}</span>
                        <div className="sm:text-right">
                          <div className="text-[#F5F5F5] font-medium">{s.value}</div>
                          {s.note && <div className="text-[10px] text-[#737373]">{s.note}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <div className="mb-2 text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                      GC2145 GPIO CARRIER PINOUT
                    </div>
                    <div className="border border-[var(--border)] divide-y divide-[#1A1A1A] bg-[#060606]">
                      {SPROUT_GPIO_TABLE.map((row) => (
                        <div key={row.signal} className="px-3 py-2 flex items-center justify-between">
                          <span className="text-[#858585]">{row.signal}</span>
                          <span className="text-[#F5F5F5]">{row.gpio}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                      LOCAL SOFTAP HTTP ENDPOINTS
                    </div>
                    <div className="border border-[var(--border)] divide-y divide-[#1A1A1A] bg-[#060606]">
                      {SPROUT_API_ENDPOINTS.map((ep) => (
                        <div key={ep.route} className="p-2.5">
                          <div className="text-[var(--accent)]">{ep.route}</div>
                          <div className="text-[11px] text-[#858585] mt-0.5">{ep.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "releases" && (
              <ReleaseTimeline
                data={githubData}
                loading={githubLoading}
                onRefresh={onRefreshGithub}
                compact={false}
              />
            )}

            {activeTab === "installation" && (
              <div className="space-y-4 font-tech text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--accent)] tracking-[0.16em] uppercase">
                    ESP32-S3 N16R8 FLASH &amp; BUILD WORKFLOW
                  </span>
                  <Link
                    href="/documentation#sprout"
                    className="text-[#F5F5F5] underline hover:text-[var(--accent)]"
                  >
                    Open Full Reference Page ↗
                  </Link>
                </div>
                <pre className="overflow-x-auto border border-[var(--border)] bg-[#030303] p-4 text-[11px] text-[#4ADE80]">
{`# Option A: Flash latest v1.2 GC2145 camera binary (0x0 fresh / 0x10000 3MiB slot)
python -m esptool --chip esp32s3 --port "$PORT" --baud 115200 write-flash 0x0 Sprout-Full-0x0.bin

# Option B: Build from source with ESP-IDF v5.5.6
git clone https://github.com/CACTUSvision/CACTUS-VISION.git
cd CACTUS-VISION/examples/gc2145-camera
idf.py set-target esp32s3 && idf.py build && idf.py -p "$PORT" flash monitor`}
                </pre>
                <p className="text-[#858585]">
                  Keep erase-all disabled when updating only the 3 MiB app slot at <code>0x10000</code>.
                  Tap BOOT briefly after startup to print the generated SoftAP password over UART0 (115200 baud).
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function ArgusShowcaseBlock({ model }: { model: VisionModelConfig }) {
  const [revealConcept, setRevealConcept] = useState(false);

  return (
    <article
      id="argus"
      aria-labelledby="argus-heading"
      className="relative overflow-hidden border-t border-[var(--border)] bg-gradient-to-b from-[#0A0A0A] via-[#060606] to-[#030303] pt-14 sm:pt-20 pb-8"
    >
      {/* Brushed silver monochrome top radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-[0.11] blur-3xl"
        style={{ background: "radial-gradient(circle, #F5F5F5, transparent 70%)" }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4 order-2 lg:order-1">
          <div data-cursor-label="ARGUS" className="cursor-target border border-[#222222] bg-[#040404]">
            <PixelTransition
              active={revealConcept}
              onActiveChange={setRevealConcept}
              gridSize={14}
              pixelColor="#f5f5f5"
              mosaic={0.4}
              pattern="ripple"
              pixelAnimation="fade"
              animationStepDuration={0.45}
              trigger="click"
              aspectRatio="88%"
              className="w-full"
              style={{ width: "100%", borderRadius: "2px" }}
              firstContent={
                <div className="relative flex h-full w-full flex-col justify-between bg-[#060606] p-5">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{
                      background:
                        "linear-gradient(135deg, rgba(245,245,245,0.08) 0%, transparent 45%, rgba(212,212,212,0.06) 100%)",
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2 font-tech text-[10px] tracking-[0.18em] text-[#858585] uppercase">
                    <span className="truncate">ARGUS PANOPTES {"//"} MONOCHROME ARCHIVE</span>
                    <span className="shrink-0 whitespace-nowrap text-[#D4D4D4]">SILVER EDITION</span>
                  </div>
                  <div className="relative z-10 my-auto flex items-center justify-center py-2">
                    <img
                      src={model.artworkPath}
                      alt={model.artworkAlt}
                      className="max-h-[280px] w-auto object-contain"
                      style={{ imageRendering: "pixelated", filter: "grayscale(100%) contrast(1.18)" }}
                    />
                  </div>
                  <div className="relative z-10 flex items-center justify-between gap-2 font-tech text-[10px] tracking-[0.14em] text-[#858585] uppercase">
                    <span>OPTICAL + INFRARED CONCEPT</span>
                    <span className="shrink-0 text-[#F5F5F5]">[ CLICK TO REVEAL ]</span>
                  </div>
                </div>
              }
              secondContent={
                <div className="h-full w-full overflow-y-auto bg-[#060606] p-4">
                  <ArgusShowcase artworkSrc={model.artworkPath} artworkAlt={model.artworkAlt} />
                </div>
              }
            />
          </div>

          <div className="flex items-center justify-between border border-[#222222] bg-[#070707] px-4 py-3 font-tech text-[11px] text-[#858585]">
            <span>CLICK PLATE FOR THERMAL / OPTICAL TRANSITION</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRevealConcept((v) => !v);
              }}
              className="cursor-target inline-flex items-center gap-1.5 text-[#F5F5F5] hover:underline uppercase min-h-[32px]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{revealConcept ? "Show Artwork" : "Open Spectral Sim"}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-7 order-1 lg:order-2">
          <div className="flex flex-wrap items-center gap-3 font-tech text-[11px] tracking-[0.16em] uppercase">
            <span className="border border-[#F5F5F5]/40 px-2.5 py-1 text-[#F5F5F5]">
              {model.code}
            </span>
            <span className="border border-[var(--border)] bg-[#060606] px-2.5 py-1 text-[#858585]">
              STATUS: {model.status}
            </span>
          </div>

          <div>
            <h3
              id="argus-heading"
              className="font-display text-5xl sm:text-7xl font-semibold tracking-[-0.035em] text-[#F5F5F5] uppercase"
            >
              <DecryptedText
                text={model.name}
                animateOn="view"
                sequential={true}
                speed={24}
                maxIterations={6}
                scrambleColor="#f5f5f5"
                className="text-[#F5F5F5]"
                encryptedClassName="text-[#858585]"
              />
            </h3>
            <p className="mt-2 font-tech text-xs sm:text-sm tracking-[0.1em] text-[#858585] uppercase">
              {model.shortTagline}
            </p>
          </div>

          <p className="font-sans-body text-fluid-body text-[#F5F5F5]/90">
            {model.description}
          </p>
          <p className="font-sans-body text-xs sm:text-sm leading-relaxed text-[#858585]">
            {model.extendedDescription}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: "Visible Optical Band",
                body: "High-contrast luminance structure and structural edge priors for compact embedded sensors.",
              },
              {
                title: "Infrared & Thermal Exploration",
                body: "Conceptual dual-band fusion investigating low-light signature cues alongside visible frames.",
              },
              {
                title: "Mythological Identity",
                body: "Inspired by Argus Panoptes—translated into restrained silver monochrome pixel-halftone plates.",
              },
              {
                title: "Strict Public Verification",
                body: "Early conceptual research: no unverified benchmarks, hardware specs, or release dates claimed.",
              },
            ].map((item) => (
              <SpotlightCard
                key={item.title}
                theme="dark"
                spotlightColor="#f5f5f5"
                intensity={0.1}
                borderGlow={0.4}
                grain={0.08}
                style={{ borderRadius: "6px", backgroundColor: "#080808" }}
                className="cursor-target border border-[#222222] !p-4"
                data-cursor-label="CONCEPT"
              >
                <div className="font-tech text-xs font-medium text-[#F5F5F5]">{item.title}</div>
                <p className="mt-1.5 font-sans-body text-xs text-[#858585] leading-relaxed">
                  {item.body}
                </p>
              </SpotlightCard>
            ))}
          </div>

          <div className="border-l-2 border-[#D4D4D4]/40 bg-[#070707] px-4 py-3 font-tech text-xs text-[#858585] leading-relaxed">
            {model.caveat}
          </div>

          <div className="pt-2">
            <Link
              href={model.actions.primaryHref}
              data-cursor-label="RESEARCH"
              className="cursor-target green-underline inline-flex items-center gap-2 border border-[#222222] bg-[#080808] px-5 py-3 min-h-[46px] font-tech text-xs tracking-[0.14em] text-[#F5F5F5] hover:border-[#F5F5F5] uppercase"
            >
              <span>[ {model.actions.primaryLabel} ↗ ]</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ModelShowcase({
  models = VISION_MODELS,
  initialSlug,
  initialGithub,
}: {
  models?: VisionModelConfig[];
  initialSlug?: string;
  initialGithub?: GitHubRepoTelemetry;
}) {
  const [firmwareModalModel, setFirmwareModalModel] = useState<VisionModelConfig | null>(null);
  const [githubData, setGithubData] = useState<GitHubRepoTelemetry | null>(initialGithub ?? null);
  const [githubLoading, setGithubLoading] = useState(!initialGithub);

  const filtered = initialSlug ? models.filter((m) => m.slug === initialSlug) : models;

  const refreshGithub = async () => {
    setGithubLoading(true);
    try {
      const res = await fetch("/api/github?refresh=1", { cache: "no-store" });
      if (res.ok) {
        setGithubData((await res.json()) as GitHubRepoTelemetry);
      }
    } catch {
      // keep existing
    } finally {
      setGithubLoading(false);
    }
  };

  useEffect(() => {
    if (initialGithub) return;
    let alive = true;
    fetch("/api/github")
      .then((r) => (r.ok ? (r.json() as Promise<GitHubRepoTelemetry>) : null))
      .then((d) => {
        if (alive && d) setGithubData(d);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setGithubLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [initialGithub]);

  return (
    <section
      id="models"
      aria-labelledby="models-heading"
      className="relative z-10 border-b border-[var(--border)] px-4 sm:px-8 lg:px-12 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] space-y-12 sm:space-y-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4">
          <div>
            <div className="font-tech text-xs tracking-[0.2em] text-[#858585] uppercase">
              [ MODEL REGISTRY ]
            </div>
            <h2
              id="models-heading"
              className="mt-2 font-display text-fluid-display font-semibold tracking-[-0.03em] text-[#F5F5F5] uppercase"
            >
              VISION <span className="text-[#858585]">ARCHITECTURES.</span>
            </h2>
          </div>

          <Link
            href="/models"
            data-cursor-label="CATALOG"
            className="cursor-target green-underline font-tech text-xs tracking-[0.14em] text-[#858585] hover:text-[#F5F5F5] uppercase py-2"
          >
            Full Registry &amp; Config ↗
          </Link>
        </div>

        {filtered.map((model) =>
          model.visualType === "sprout-mascot" ? (
            <SproutShowcaseBlock
              key={model.id}
              model={model}
              githubData={githubData}
              githubLoading={githubLoading}
              onRefreshGithub={() => void refreshGithub()}
              onOpenFirmware={setFirmwareModalModel}
            />
          ) : (
            <ArgusShowcaseBlock key={model.id} model={model} />
          )
        )}
      </div>

      {firmwareModalModel?.firmware && (
        <FirmwareModal
          open={Boolean(firmwareModalModel)}
          onClose={() => setFirmwareModalModel(null)}
          firmware={firmwareModalModel.firmware}
          modelName={firmwareModalModel.name}
          githubData={githubData}
        />
      )}
    </section>
  );
}
