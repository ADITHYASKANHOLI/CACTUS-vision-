"use client";

import React, { useEffect, useRef } from "react";
import { useLab } from "@/components/LabProvider";

const NOISE_CHARS = [".", ":", ";", "+", "=", "*", "#", "%", "&", "/"];

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  char: string;
}

export function LabBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridWrapperRef = useRef<HTMLDivElement>(null);
  const { reducedMotion, theme, activeSection } = useLab();

  const sectionRef = useRef(activeSection);
  useEffect(() => {
    sectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let cols = 0;
    let rows = 0;
    const cell = 38;

    const pointer = { x: -9999, y: -9999 };
    const driftParticles: AmbientParticle[] = [];
    const mutations = new Map<number, { ch: string; until: number }>();

    const initGrid = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);

      driftParticles.length = 0;
      const count = width < 640 ? 10 : 20;
      for (let i = 0; i < count; i++) {
        driftParticles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.18,
          phase: Math.random() * Math.PI * 2,
          char: NOISE_CHARS[i % NOISE_CHARS.length],
        });
      }
    };

    initGrid();

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!reducedMotion && gridWrapperRef.current) {
        const px = ((e.clientX / Math.max(1, width)) - 0.5) * -8;
        const py = ((e.clientY / Math.max(1, height)) - 0.5) * -8;
        gridWrapperRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
      }
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      if (gridWrapperRef.current) {
        gridWrapperRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    };

    window.addEventListener("resize", initGrid);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    let rafId = 0;
    let lastDraw = 0;

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      if (!reducedMotion && now - lastDraw < 46) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDraw = now;

      const sec = sectionRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!reducedMotion && Math.random() < 0.25 && cols > 0 && rows > 0) {
        const key = Math.floor(Math.random() * rows) * cols + Math.floor(Math.random() * cols);
        mutations.set(key, {
          ch: NOISE_CHARS[Math.floor(Math.random() * NOISE_CHARS.length)],
          until: now + 900 + Math.random() * 1400,
        });
        if (mutations.size > 20) {
          const first = mutations.keys().next().value;
          if (first !== undefined) mutations.delete(first);
        }
      }

      const greenHex =
        theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
      const silverHex = "#D4D4D4";

      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const seed = Math.sin(c * 19.3 + r * 73.7) * 43758.5453;
          const frac = seed - Math.floor(seed);

          const densityCutoff =
            sec === "home" ? 0.04 : sec === "about" ? 0.09 : sec === "join" ? 0.045 : 0.08;
          if (frac > densityCutoff) continue;

          let px = c * cell + cell * 0.5;
          let py = r * cell + cell * 0.5;

          if (sec === "home") {
            const nx = Math.abs(px / width - 0.5);
            const ny = Math.abs(py / height - 0.42);
            if (nx < 0.46 && ny < 0.38) continue;
          }

          const idx = r * cols + c;
          const mut = mutations.get(idx);
          let ch = NOISE_CHARS[Math.floor((frac / densityCutoff) * NOISE_CHARS.length) % NOISE_CHARS.length];
          if (mut) {
            if (now < mut.until) ch = mut.ch;
            else mutations.delete(idx);
          }

          let alpha = sec === "home" ? 0.045 : 0.068;
          let fill = sec === "argus" ? "#858585" : "#6A6A6A";

          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (!reducedMotion && dist < 130 && dist > 1) {
            const push = (1 - dist / 130) * 5;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
            alpha += (1 - dist / 130) * 0.12;
            if (dist < 64) {
              fill = sec === "argus" ? silverHex : greenHex;
            }
          }

          ctx.globalAlpha = alpha;
          ctx.fillStyle = fill;
          ctx.fillText(ch, px, py);
        }
      }

      if (!reducedMotion) {
        const t = now * 0.001;
        if (sec === "sprout" || sec === "join") {
          for (let i = 0; i < Math.min(7, driftParticles.length); i++) {
            const p = driftParticles[i];
            const pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + p.phase);
            if (pulse > 0.35) {
              ctx.globalAlpha = (pulse - 0.35) * (sec === "sprout" ? 0.3 : 0.2);
              ctx.fillStyle = greenHex;
              ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
            }
          }
        } else if (sec === "argus") {
          for (let i = 0; i < 6; i++) {
            const sx = ((i + 0.5) / 6) * width + Math.sin(t * 0.25 + i) * 30;
            ctx.globalAlpha = 0.04;
            ctx.fillStyle = silverHex;
            ctx.fillRect(Math.round(sx), 0, 1, height);
          }
        } else if (sec === "about") {
          ctx.font = '500 10px "JetBrains Mono", monospace';
          for (const p of driftParticles) {
            p.x = (p.x + p.vx + width) % width;
            p.y = (p.y + p.vy + height) % height;
            ctx.globalAlpha = 0.095;
            ctx.fillStyle = "#858585";
            ctx.fillText(p.char, p.x, p.y);
          }
        }
      }

      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", initGrid);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [reducedMotion, theme]);

  const gridOpacity =
    activeSection === "home"
      ? "opacity-10"
      : activeSection === "research"
        ? "opacity-75"
        : activeSection === "sprout"
          ? "opacity-65"
          : activeSection === "argus"
            ? "opacity-30"
            : "opacity-45";

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div className="absolute inset-0 bg-[#030303]" />
      {/* Active-section progress hairline */}
      <div
        className="fixed top-0 left-0 right-0 z-[580] h-[2px] origin-left bg-[#B6FF35]/85 transition-none"
        style={{ transform: "scaleX(var(--lab-scroll-progress, 0))" }}
      />
      <div
        ref={gridWrapperRef}
        className={`absolute -inset-4 tech-grid-surface transition-opacity duration-500 will-change-transform ${gridOpacity}`}
        style={
          activeSection === "sprout" && theme !== "monochrome"
            ? {
                backgroundImage:
                  "linear-gradient(to right, rgba(182, 255, 53, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(182, 255, 53, 0.055) 1px, transparent 1px)",
              }
            : undefined
        }
      />
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          activeSection === "join" && theme !== "monochrome" ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(circle at 80% 70%, rgba(182, 255, 53, 0.055), transparent 55%)",
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 film-grain-overlay opacity-65" />
      <div className="absolute inset-0 scanlines-overlay opacity-40" />
    </div>
  );
}
