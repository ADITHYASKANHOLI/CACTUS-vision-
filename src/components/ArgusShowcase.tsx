"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

/**
 * Distinctive silver/monochrome showcase for ARGUS Panoptes:
 *  - Drifting silver ASCII depth particles
 *  - Pointer-driven depth parallax on supplied monochrome artwork
 *  - Slowly illuminating mythological eye
 *  - Artistic visible-light <-> thermal-inspired landscape sweep
 */
export function ArgusShowcase({
  artworkSrc,
  artworkAlt,
}: {
  artworkSrc: string;
  artworkAlt: string;
}) {
  const [spectrumMix, setSpectrumMix] = useState(35);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const eyeCanvasRef = useRef<HTMLCanvasElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const landscapeCanvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useLab();

  // Drifting Silver ASCII Particles Backdrop inside ARGUS Plate
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 360;
    const h = 230;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const glyphs = [".", ":", ";", "+", "*", "%", "0"];
    const nodes = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 73) % w),
      y: ((i * 47) % h),
      speed: 0.12 + (i % 5) * 0.05,
      ch: glyphs[i % glyphs.length],
      phase: i * 0.6,
    }));

    let rafId = 0;
    let lastDraw = 0;

    const drawParticles = (now: number) => {
      if (document.hidden) {
        if (!reducedMotion) rafId = requestAnimationFrame(drawParticles);
        return;
      }
      if (!reducedMotion && now - lastDraw < 48) {
        rafId = requestAnimationFrame(drawParticles);
        return;
      }
      lastDraw = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const t = now * 0.001;
      for (const n of nodes) {
        if (!reducedMotion) {
          n.y = (n.y - n.speed + h) % h;
        }
        const glow = 0.16 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.1 + n.phase));
        ctx.globalAlpha = glow;
        ctx.fillStyle = "#F5F5F5";
        ctx.fillText(n.ch, n.x, n.y);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawParticles);
      }
    };

    drawParticles(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Slowly Illuminating Mythological Panoptes Third Eye
  useEffect(() => {
    const canvas = eyeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 220;
    const h = 92;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    let rafId = 0;
    let lastDraw = 0;

    const renderEye = (now: number) => {
      if (document.hidden) {
        if (!reducedMotion) rafId = requestAnimationFrame(renderEye);
        return;
      }
      if (!reducedMotion && now - lastDraw < 38) {
        rafId = requestAnimationFrame(renderEye);
        return;
      }
      lastDraw = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cols = 32;
      const rows = 10;
      const cw = w / cols;
      const ch = h / rows;
      const t = now * 0.001;
      const illumination = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.85));

      const gx = reducedMotion ? 0 : Math.sin(t * 0.8) * 0.22;
      const gy = reducedMotion ? 0 : Math.cos(t * 1.1) * 0.1;
      const thermalRatio = spectrumMix / 100;
      const accent =
        theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";

      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        const ny = ((r + 0.5) / rows) * 2 - 1;
        for (let c = 0; c < cols; c++) {
          const nx = ((c + 0.5) / cols) * 2 - 1;
          const diamond = Math.abs(nx) * 0.92 + Math.abs(ny) * 1.12;
          if (diamond > 0.96) continue;

          let char = ".";
          let color = "#737373";
          let alpha = 0.65;

          if (diamond > 0.8) {
            char = Math.abs(nx) > 0.5 ? "/" : "-";
            color = thermalRatio > 0.5 ? "#F97316" : "#F5F5F5";
          } else {
            const dist = Math.hypot((nx - gx) * 1.4, ny - gy);
            if (dist < 0.22) {
              char = dist < 0.09 ? "@" : "0";
              color = dist < 0.09 ? "#FFFFFF" : thermalRatio > 0.5 ? accent : "#F5F5F5";
              alpha = illumination;
            } else if (dist < 0.52) {
              const ang = Math.atan2(ny - gy, (nx - gx) * 1.4);
              char = Math.sin(ang * 12 + t * 2) > 0 ? "%" : "+";
              color =
                thermalRatio > 0.5
                  ? Math.sin(ang * 6) > 0
                    ? "#EF4444"
                    : accent
                  : "#E5E5E0";
              alpha = 0.5 + 0.5 * illumination;
            } else {
              char = ":";
              color = "#A3A3A3";
              alpha = 0.48;
            }
          }

          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.fillText(char, (c + 0.5) * cw, (r + 0.5) * ch);
        }
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderEye);
      }
    };

    renderEye(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, spectrumMix, theme]);

  // Visible-Light <-> Thermal-Inspired Landscape Transition Canvas
  useEffect(() => {
    const canvas = landscapeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 420;
    const h = 148;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    let rafId = 0;
    let lastDraw = 0;

    const renderScene = (now: number) => {
      if (document.hidden) {
        if (!reducedMotion) rafId = requestAnimationFrame(renderScene);
        return;
      }
      if (!reducedMotion && now - lastDraw < 48) {
        rafId = requestAnimationFrame(renderScene);
        return;
      }
      lastDraw = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cols = 48;
      const rows = 13;
      const cw = w / cols;
      const ch = h / rows;
      const t = reducedMotion ? 0 : now * 0.0008;
      const splitCol = (spectrumMix / 100) * cols;

      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const chars = [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@"];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ridge1 = 4.5 + Math.sin(c * 0.22 + t * 0.3) * 1.4;
          const ridge2 = 7.2 + Math.cos(c * 0.16 - t * 0.2) * 1.1;
          const figX = 24 + Math.sin(t * 0.9) * 8;
          const distFig = Math.hypot((c - figX) * 0.65, r - 8.5);
          const heatBlob = Math.max(0, 1 - distFig / 3.4);

          let intensity = 0.12;
          if (r >= ridge2) intensity = 0.52;
          else if (r >= ridge1) intensity = 0.3;
          intensity = Math.min(1, intensity + heatBlob * 0.85);

          const isThermalSide = c < splitCol;
          const glyphIdx = Math.min(chars.length - 1, Math.floor(intensity * chars.length));
          const chChar = chars[glyphIdx];
          if (chChar === " ") continue;

          if (isThermalSide) {
            if (heatBlob > 0.45) ctx.fillStyle = "#FACC15";
            else if (heatBlob > 0.18) ctx.fillStyle = "#F97316";
            else if (intensity > 0.45)
              ctx.fillStyle =
                theme === "monochrome" ? "#D4D4D4" : theme === "green" ? "#A3FF12" : "#B6FF35";
            else ctx.fillStyle = "#3B82F6";
          } else {
            if (intensity > 0.75) ctx.fillStyle = "#F5F5F5";
            else if (intensity > 0.45) ctx.fillStyle = "#D4D4D4";
            else ctx.fillStyle = "#52524E";
          }

          ctx.fillText(chChar, (c + 0.5) * cw, (r + 0.5) * ch);
        }
      }

      const sx = splitCol * cw;
      ctx.fillStyle =
        theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
      ctx.fillRect(Math.round(sx), 0, 1, h);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderScene);
      }
    };

    renderScene(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, spectrumMix, theme]);

  return (
    <div
      className="space-y-4"
      onPointerMove={(e) => {
        if (reducedMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 12;
        const py = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 10;
        setParallax({ x: px, y: py });
      }}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
    >
      {/* Top Row: Parallax Monochrome Artwork + Brushed Silver Reflections + Illuminated Eye */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
        <div className="sm:col-span-7 relative overflow-hidden border border-[#222222] bg-[#060606] p-4 flex flex-col justify-between min-h-[250px]">
          <canvas
            ref={particleCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          />

          {/* Brushed silver diagonal reflection sheen responsive to parallax */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35 transition-transform duration-300"
            style={{
              background:
                "linear-gradient(125deg, transparent 22%, rgba(245,245,245,0.14) 48%, rgba(212,212,212,0.04) 55%, transparent 72%)",
              transform: reducedMotion
                ? undefined
                : `translate3d(${(parallax.x * 1.4).toFixed(1)}px, ${(parallax.y * 0.8).toFixed(1)}px, 0)`,
            }}
          />

          {/* Atmospheric silver crown rim light */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 right-2 h-44 w-56 rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, #F5F5F5, transparent 72%)" }}
          />

          <div className="relative z-10 flex items-center justify-between font-tech text-[10px] tracking-[0.16em] text-[#858585] uppercase">
            <span>MYTHOLOGICAL_PLATE {"//"} ARGUS</span>
            <span className="text-[#D4D4D4]">BRUSHED SILVER</span>
          </div>

          <div className="relative z-10 my-3 flex items-center justify-end overflow-hidden bg-[#080808]/75 border-y border-[#1C1C1C]">
            {/* Monochrome pixel scanline distortion shimmer on hover */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20 mix-blend-screen"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 3px)",
                transform: reducedMotion
                  ? undefined
                  : `translateY(${(parallax.y * 0.35).toFixed(1)}px)`,
              }}
            />
            <img
              src={artworkSrc}
              alt={artworkAlt}
              className="h-[205px] w-auto object-contain object-right transition-transform duration-200 will-change-transform"
              style={{
                imageRendering: "pixelated",
                transform: reducedMotion
                  ? undefined
                  : `translate3d(${(-parallax.x).toFixed(1)}px, ${(-parallax.y).toFixed(1)}px, 0) scale(1.04) skewX(${(parallax.x * 0.12).toFixed(2)}deg)`,
                filter:
                  spectrumMix > 55
                    ? "grayscale(20%) contrast(1.26) sepia(35%) hue-rotate(48deg)"
                    : "grayscale(100%) contrast(1.18) brightness(1.04)",
              }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#030303]/85 via-transparent to-transparent" />
          </div>

          <div className="relative z-10 font-tech text-[10px] tracking-[0.14em] text-[#858585] uppercase">
            CONCEPT ARTWORK · ZERO INVENTED METRICS
          </div>
        </div>

        <div className="sm:col-span-5 border border-[#222222] bg-[#060606] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between font-tech text-[10px] tracking-[0.16em] text-[#858585]">
            <span>PANOPTES_EYE</span>
            <span className="text-[#D4D4D4]">ILLUMINATING</span>
          </div>
          <canvas
            ref={eyeCanvasRef}
            aria-label="Slowly illuminating ARGUS Panoptes silver ASCII eye"
            className="my-2 h-[96px] w-full border border-[#1A1A1A] bg-[#030303]"
          />
          <div className="font-tech text-[10px] leading-relaxed text-[#858585]">
            Symbolic multi-band sentinel node. Artistic concept visualization only.
          </div>
        </div>
      </div>

      {/* Artistic Visible-Light <-> Thermal-Inspired Landscape Transition */}
      <div className="border-t border-[#222222] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="font-tech text-[10px] tracking-[0.16em] text-[#D4D4D4] uppercase">
            SPECTRAL TRANSITION CONCEPT {"//"} THERMAL ← {spectrumMix}% → OPTICAL
          </span>
          <div className="flex items-center gap-1.5">
            {[
              { label: "OPTICAL", val: 0 },
              { label: "SPLIT 50%", val: 50 },
              { label: "THERMAL", val: 100 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSpectrumMix(preset.val);
                }}
                className={`border px-2.5 py-1 min-h-[34px] font-tech text-[10px] tracking-[0.12em] uppercase transition-colors ${
                  Math.abs(spectrumMix - preset.val) < 12
                    ? "border-[#D4D4D4] text-[#F5F5F5] bg-[#141414]"
                    : "border-[#222222] text-[#858585] hover:text-[#F5F5F5]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <canvas
          ref={landscapeCanvasRef}
          aria-label="Artistic ASCII landscape transitioning between thermal-inspired and visible-light monochrome bands"
          className="h-[132px] w-full border border-[#1A1A1A] bg-[#030303]"
        />

        <div className="mt-3 flex items-center gap-3">
          <label
            htmlFor="argus-spectrum-slider"
            className="font-tech text-[10px] tracking-[0.14em] text-[#858585] uppercase whitespace-nowrap"
          >
            SWEEP BAND
          </label>
          <input
            id="argus-spectrum-slider"
            type="range"
            min={0}
            max={100}
            value={spectrumMix}
            onChange={(e) => setSpectrumMix(Number(e.target.value))}
            className="w-full accent-[#D4D4D4] cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
