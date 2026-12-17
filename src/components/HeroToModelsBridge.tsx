"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { OFFICIAL_LOGO_MATRIX } from "@/config/brand";
import { useLab } from "@/components/LabProvider";

gsap.registerPlugin(ScrollTrigger);

interface BridgeParticle {
  col: number;
  row: number;
  sx: number;
  sy: number;
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  digit: string;
  accent: boolean;
}

const GRID_METRICS = [
  { code: "01", label: "FLASH STORAGE", val: "16 MB" },
  { code: "02", label: "OCTAL PSRAM", val: "8 MB" },
  { code: "03", label: "APP FIRMWARE", val: "3.11 MB" },
  { code: "04", label: "PATCH VECTOR", val: "768-D" },
];

export function HeroToModelsBridge() {
  const triggerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBadgeRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const { theme, reducedMotion } = useLab();

  useEffect(() => {
    const triggerEl = triggerRef.current;
    const canvas = canvasRef.current;
    if (!triggerEl || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Extract target pixels from official 25x42 matrix for Stage 3 Sprout particle emergence
    const logoTargets: Array<{ x: number; y: number }> = [];
    OFFICIAL_LOGO_MATRIX.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== ".") {
          logoTargets.push({ x: rx / 25, y: ry / 42 });
        }
      }
    });

    const particles: BridgeParticle[] = [];
    const total = Math.min(240, logoTargets.length);
    for (let i = 0; i < total; i++) {
      const lt = logoTargets[Math.floor((i / total) * logoTargets.length)];
      const angle = (i / total) * Math.PI * 2 + Math.sin(i) * 0.4;
      const ring = 0.22 + ((i * 7) % 13) / 26;
      const gridCol = i % 24;
      const gridRow = Math.floor(i / 24);
      particles.push({
        col: gridCol,
        row: gridRow,
        sx: 0.5 + Math.cos(angle) * ring * 0.72,
        sy: 0.5 + Math.sin(angle) * ring * 0.52,
        gx: (gridCol + 0.5) / 24,
        gy: (gridRow + 0.5) / Math.max(1, Math.ceil(total / 24)),
        tx: 0.76 + (lt.x - 0.5) * 0.22,
        ty: 0.5 + (lt.y - 0.5) * 0.68,
        digit: String((i % 9) + 1),
        accent: i % 5 === 0,
      });
    }

    const progress = { value: reducedMotion ? 1 : 0 };

    const drawStage = (p: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, rect.width);
      const h = Math.max(160, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const accent =
        theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
      const s1 = Math.min(1, p / 0.45);
      const s2 = p < 0.45 ? 0 : Math.min(1, (p - 0.45) / 0.55);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(3)})`;
      }
      if (stageBadgeRef.current) {
        stageBadgeRef.current.textContent =
          p < 0.34
            ? "PHASE 01 // EYE DISPERSION"
            : p < 0.68
              ? "PHASE 02 // NUMERICAL SPECIFICATION MATRIX"
              : "PHASE 03 // SPROUT EMERGENCE";
      }
      if (cardsRef.current) {
        const reveal = p < 0.2 ? 0.3 : Math.min(1, 0.3 + p * 0.9);
        cardsRef.current.style.opacity = reveal.toFixed(2);
      }

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        let x: number;
        let y: number;
        if (s2 <= 0) {
          const e = 1 - Math.pow(1 - s1, 2);
          x = (pt.sx + (pt.gx - pt.sx) * e) * w;
          y = (pt.sy + (pt.gy - pt.sy) * e) * h;
        } else {
          const e = 1 - Math.pow(1 - s2, 3);
          x = (pt.gx + (pt.tx - pt.gx) * e) * w;
          y = (pt.gy + (pt.ty - pt.gy) * e) * h;
        }

        if (s2 > 0.72) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = pt.accent ? accent : "#F5F5F5";
          ctx.fillRect(Math.round(x - 2), Math.round(y - 2), 4, 4);
        } else {
          ctx.globalAlpha = pt.accent ? 0.92 : 0.48;
          ctx.fillStyle = pt.accent ? accent : "#A3A3A3";
          const ch = p > 0.32 && p < 0.75 ? pt.digit : pt.accent ? "#" : "+";
          ctx.fillText(ch, x, y);
        }
      }
      ctx.globalAlpha = 1;
    };

    drawStage(progress.value);

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktopMotion: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        mobileOrReduced: "(max-width: 1023px), (prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { desktopMotion } = context.conditions as {
          desktopMotion: boolean;
          mobileOrReduced: boolean;
        };

        if (reducedMotion) {
          drawStage(1);
          return;
        }

        gsap.to(progress, {
          value: 1,
          ease: "none",
          scrollTrigger: {
            trigger: triggerEl,
            start: desktopMotion ? "top 80px" : "top 85%",
            end: desktopMotion ? "+=68%" : "bottom 40%",
            scrub: 0.45,
            pin: desktopMotion,
            pinSpacing: true,
            anticipatePin: 1,
            onUpdate: () => drawStage(progress.value),
          },
        });
      }
    );

    const onResize = () => drawStage(progress.value);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      mm.revert();
    };
  }, [reducedMotion, theme]);

  return (
    <section
      ref={triggerRef}
      aria-label="Scroll transition from Living ASCII Eye to Model Registry"
      className="relative z-10 border-b border-[var(--border)] bg-[var(--bg)] px-4 sm:px-8 lg:px-12 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1440px] border border-[var(--border)] bg-[var(--surface)]/80 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 font-tech text-[10px] sm:text-[11px] tracking-[0.18em] uppercase">
          <span ref={stageBadgeRef} className="text-[var(--accent)]">
            PHASE 01 {"//"} EYE DISPERSION
          </span>
          <span className="text-[var(--titanium)]">
            SCROLL-CHOREOGRAPHED MORPH · REVERSIBLE
          </span>
        </div>

        <div className="h-[1px] w-full bg-[#1C1C1C] overflow-hidden">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[var(--accent)]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8">
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="h-[180px] sm:h-[220px] w-full border border-[var(--border)] bg-[#030303]"
            />
          </div>

          <div ref={cardsRef} className="lg:col-span-4 grid grid-cols-2 gap-2.5 font-tech">
            {GRID_METRICS.map((m) => (
              <div key={m.code} className="border border-[var(--border)] bg-[#0E0E0E] p-3">
                <div className="text-[10px] tracking-[0.14em] text-[var(--titanium)]">
                  {m.code} {"//"} {m.label}
                </div>
                <div className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#F5F5F5]">
                  {m.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
