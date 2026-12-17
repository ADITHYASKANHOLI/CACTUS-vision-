"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

const PIPELINE_STAGES = [
  {
    id: 0,
    code: "01",
    name: "Camera capture",
    hardware: "GC2145 SCCB 0x3c · XCLK 15 MHz",
    detail: "Sensor clocks raw BAYER/YUV array inside the OV/GC peripheral DMA ring buffer.",
    sizeTag: "160 × 120 SENSOR ROI",
  },
  {
    id: 1,
    code: "02",
    name: "RGB565 frame",
    hardware: "Octal PSRAM Frame Buffer",
    detail: "19,200 packed 16-bit pixels (38,400 bytes total) stored in PSRAM in big/little-endian order.",
    sizeTag: "38,400 BYTES / FRAME",
  },
  {
    id: 2,
    code: "03",
    name: "16 × 16 centre patch",
    hardware: "Central Crop [72..88, 52..68]",
    detail: "256 RGB pixels (768 UINT8 channels normalized [-1, +1]) extracted at image center.",
    sizeTag: "16 × 16 × 3 = 768 INPUTS",
  },
  {
    id: 3,
    code: "04",
    name: "Patch projection",
    hardware: "lfm_project · 1.18 MB BF16",
    detail: "Each of 768 rows computes dot(W_i, x) + bias_i from flash/PSRAM-mapped BF16 tensors.",
    sizeTag: "768 × 768 AFFINE MATRIX",
  },
  {
    id: 4,
    code: "05",
    name: "768-dimensional feature vector",
    hardware: "float out[768] · 3,072 bytes",
    detail: "Final 3,072-byte float32 embedding ready alongside /frame JPEG response on 192.168.4.1.",
    sizeTag: "768 FLOAT32 FEATURES",
  },
] as const;

export function SproutPipelineVisualizer() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [memoryProfile, setMemoryProfile] = useState<"camera" | "selftest">("camera");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useLab();

  // Auto-advance illustrative stages cleanly when visible
  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = window.setInterval(() => {
      setStage((s) => (s + 1) % PIPELINE_STAGES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion]);

  // Draw crisp Canvas 2D local procedural sample frame & projection activation vector
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 520;
    const h = 210;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const accent =
      theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
    const cols = 40;
    const rows = 30;
    const imgW = 200;
    const imgH = 150;
    const ox = 16;
    const oy = 30;
    const pw = imgW / cols;
    const ph = imgH / rows;

    // 1. Render local illustrative sample frame (desert silhouette + thermal sun disk)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = c - 20;
        const sun = Math.hypot(c - 28, r - 7) < 4.2;
        const cactusTrunk = Math.abs(dx) <= 1 && r >= 8 && r <= 23;
        const cactusArmL = c >= 14 && c <= 19 && r >= 13 && r <= 15;
        const cactusArmR = c >= 21 && c <= 25 && r >= 11 && r <= 13;
        const horizon = r >= 22 + Math.sin(c * 0.35) * 1.3;

        let color = "#141414";
        if (cactusTrunk || cactusArmL || cactusArmR) {
          color = stage === 1 ? "#22C55E" : accent;
        } else if (sun) {
          color = stage === 1 ? "#EAB308" : "#F5F5F5";
        } else if (horizon) {
          color = "#2A2A28";
        } else {
          color = (r + c) % 4 === 0 ? "#121212" : "#0A0A0A";
        }

        // Dim outside 16x16 centre patch at Stage >= 2 to spotlight center crop
        const inPatch = c >= 18 && c <= 22 && r >= 13 && r <= 17;
        ctx.globalAlpha = stage >= 2 && !inPatch ? 0.28 : 0.92;
        ctx.fillStyle = color;
        ctx.fillRect(ox + c * pw, oy + r * ph, Math.ceil(pw), Math.ceil(ph));
      }
    }
    ctx.globalAlpha = 1;

    // Frame border & center patch reticle
    ctx.strokeStyle = stage === 0 ? accent : "#3A3A3A";
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, imgW, imgH);

    // Highlight 16x16 centre crop box
    if (stage >= 2) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + 18 * pw, oy + 13 * ph, 5 * pw, 5 * ph);
    }

    // 2. Right Panel: Zoomed Patch + BF16 Weights / 768-D Feature Spectrum
    const rx = 240;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = "#A3A3A3";
    ctx.fillText("LOCAL SAMPLE // 160×120", ox, 18);

    if (stage <= 1) {
      ctx.fillStyle = "#A3A3A3";
      ctx.fillText(
        stage === 0 ? "WAITING FOR VSYNC/HREF..." : "PACKING RGB565 WORDS...",
        rx,
        96
      );
      ctx.strokeStyle = "#262626";
      ctx.strokeRect(rx, oy, 264, imgH);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = stage === 1 && i % 2 === 0 ? accent : "#262626";
        ctx.fillRect(rx + 14 + i * 30, oy + 90, 22, 6);
      }
    } else if (stage === 2) {
      ctx.fillStyle = accent;
      ctx.fillText("CENTRE PATCH [16×16×3 = 768 CH]", rx, 18);
      const cell = 12;
      for (let py = 0; py < 8; py++) {
        for (let px = 0; px < 8; px++) {
          const val = Math.sin(px * 0.9 + py * 0.7);
          ctx.fillStyle = val > 0.25 ? accent : val > -0.2 ? "#A3A3A3" : "#262626";
          ctx.fillRect(rx + px * cell, oy + 12 + py * cell, cell - 1, cell - 1);
        }
      }
      ctx.fillStyle = "#F5F5F5";
      ctx.fillText("UINT8 -> NORM [-1.0, +1.0]", rx + 110, oy + 46);
      ctx.fillStyle = "#A3A3A3";
      ctx.fillText("256 PIXELS · 768 SCALARS", rx + 110, oy + 66);
    } else if (stage === 3) {
      ctx.fillStyle = accent;
      ctx.fillText("AFFINE PROJECTION // 1.18 MB BF16", rx, 18);
      ctx.font = '500 9px "JetBrains Mono", monospace';
      for (let r = 0; r < 10; r++) {
        let rowStr = "";
        for (let c = 0; c < 18; c++) {
          const v = Math.sin(r * 1.7 + c * 2.3);
          rowStr += v > 0.35 ? "#" : v > 0 ? "+" : ".";
        }
        ctx.fillStyle = r % 3 === 0 ? accent : "#A3A3A3";
        ctx.fillText(rowStr + "  × x + b", rx, oy + 18 + r * 13);
      }
    } else {
      ctx.fillStyle = accent;
      ctx.fillText("OUTPUT VECTOR // float32[768]", rx, 18);
      ctx.strokeStyle = "#262626";
      ctx.strokeRect(rx, oy, 264, imgH);
      const bars = 48;
      for (let i = 0; i < bars; i++) {
        const norm = 0.5 + 0.45 * Math.sin(i * 0.42) * Math.cos(i * 0.17);
        const bh = Math.round(norm * 105);
        ctx.fillStyle = i % 7 === 0 ? accent : "#D4D4CE";
        ctx.fillRect(rx + 8 + i * 5.2, oy + 132 - bh, 3.5, bh);
      }
      ctx.fillStyle = "#F5F5F5";
      ctx.fillText("3,072 BYTES / 768 DIMS", rx + 8, oy + 144);
    }
  }, [stage, theme]);

  const currentStage = PIPELINE_STAGES[stage];

  return (
    <div className="space-y-6 font-tech">
      {/* Memory Separation Visualizer: Flash Storage vs Runtime Memory */}
      <div className="border border-[var(--border)] bg-[#070707] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
              MEMORY ARCHITECTURE // FLASH VS RUNTIME SEPARATION
            </div>
            <p className="mt-1 font-sans-body text-xs text-[#D4D4D4]">
              Non-volatile SPI Flash binaries and volatile Octal PSRAM/SRAM buffers remain strictly independent metrics.
            </p>
          </div>
          <div className="inline-flex border border-[var(--border)] bg-[#030303]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMemoryProfile("camera");
              }}
              className={`px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                memoryProfile === "camera"
                  ? "bg-[var(--accent)] text-[#030303] font-semibold"
                  : "text-[#858585] hover:text-[#F5F5F5]"
              }`}
            >
              Camera App (3.11 MB)
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMemoryProfile("selftest");
              }}
              className={`px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                memoryProfile === "selftest"
                  ? "bg-[var(--accent)] text-[#030303] font-semibold"
                  : "text-[#858585] hover:text-[#F5F5F5]"
              }`}
            >
              Self-Test (1.44 MB)
            </button>
          </div>
        </div>

        {/* Bar 1: Non-Volatile Flash Storage (16 MB) */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between text-[11px]">
            <span className="text-[#F5F5F5]">SPI FLASH STORAGE (NON-VOLATILE) — 16 MB TOTAL</span>
            <span className="text-[var(--accent)]">
              {memoryProfile === "camera"
                ? "3.11 MB CAMERA BINARY (3,108,928 B)"
                : "1.44 MB MERGED SELFTEST (1,442,448 B)"}
            </span>
          </div>
          <div className="flex h-6 w-full overflow-hidden border border-[var(--border)] bg-[#030303]">
            <div
              className="flex items-center justify-center bg-[var(--accent)] text-[#030303] text-[9px] font-semibold transition-all duration-300"
              style={{ width: memoryProfile === "camera" ? "19.5%" : "9%" }}
              title="Application image"
            >
              APP
            </div>
            <div
              className="flex items-center justify-center bg-[#4ADE80]/30 border-l border-[#030303] text-[var(--accent)] text-[9px]"
              style={{ width: "7.4%" }}
              title="Embedded 1.18 MB BF16 projection weights inside binary"
            >
              W
            </div>
            <div className="flex-1 flex items-center px-2 text-[9px] text-[#858585]">
              PARTITION HEADROOM / OTA / NVS
            </div>
          </div>
        </div>

        {/* Bar 2: Volatile Runtime Memory (8 MB Octal PSRAM + SRAM) */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between text-[11px]">
            <span className="text-[#F5F5F5]">RUNTIME MEMORY (VOLATILE PSRAM) — 8 MB OCTAL PSRAM</span>
            <span className="text-[#D4D4CE]">DMA RGB565 (38.4 KB) + ESPDet-Pico + float32[768]</span>
          </div>
          <div className="flex h-6 w-full overflow-hidden border border-[#262626] bg-[#050505]">
            <div className="w-[14%] bg-[#F5F5F5] text-[#050505] flex items-center justify-center text-[9px] font-semibold">
              DMA + HTTP
            </div>
            <div className="w-[22%] bg-[#525252] text-[#F5F5F5] border-l border-[#050505] flex items-center justify-center text-[9px]">
              ESPDet-Pico
            </div>
            <div className="flex-1 flex items-center px-2 text-[9px] text-[#737373]">
              PSRAM WORKSPACE HEAP
            </div>
          </div>
        </div>

        {/* Off-device comparison */}
        <div className="border-t border-[#1D1D1D] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
          <span>OFF-DEVICE REFERENCE: Full LiquidAI/LFM2-VL-450M (450,822,656 params · 214.97 MiB @ 4-bit)</span>
          <span className="border border-[#262626] px-2 py-0.5 text-[10px] text-[#A3A3A3]">
            NOT ON MCU
          </span>
        </div>
      </div>

      {/* Interactive Local Pipeline Stage Demonstrator */}
      <div className="border border-[var(--border)] bg-[#070707] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
              ILLUSTRATIVE PIPELINE SIMULATION · LOCAL SAMPLE FRAME
            </div>
            <div className="mt-1 text-xs text-[#D4D4D4]">
              Step through the five data stages using an illustrative sample frame (not live hardware stream).
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#101010] px-3 py-1.5 min-h-[34px] text-[10px] text-[#F5F5F5] hover:border-[var(--accent)]"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 text-[var(--accent)]" />}
              <span>{playing ? "PAUSE" : "PLAY"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStage(0);
              }}
              aria-label="Reset pipeline demonstration"
              className="inline-flex items-center justify-center border border-[var(--border)] bg-[#101010] p-1.5 min-h-[34px] min-w-[34px] text-[#858585] hover:text-[#F5F5F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 5 interactive stages */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {PIPELINE_STAGES.map((st, idx) => {
            const active = stage === idx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPlaying(false);
                  setStage(idx);
                }}
                className={`text-left border p-2.5 transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[#121212]"
                    : "border-[var(--border)] bg-[#030303] hover:border-[#525252]"
                }`}
              >
                <div className={`text-[10px] ${active ? "text-[var(--accent)]" : "text-[#858585]"}`}>
                  STAGE {st.code}
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#F5F5F5] leading-snug">
                  {st.name}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              aria-label="Illustrative canvas simulation of Sprout five-stage vision pipeline using a local sample image"
              className="w-full h-auto border border-[var(--border)] bg-[#030303]"
            />
          </div>

          <div className="lg:col-span-5 border border-[var(--border)] bg-[#0D0D0D] p-4 space-y-2.5">
            <div className="text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
              STAGE {currentStage.code} {"//"} {currentStage.sizeTag}
            </div>
            <div className="font-display text-lg font-semibold text-[#F5F5F5]">
              {currentStage.name}
            </div>
            <div className="text-[11px] text-[#D4D4D4]">{currentStage.hardware}</div>
            <p className="font-sans-body text-xs text-[#858585] leading-relaxed">
              {currentStage.detail}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
