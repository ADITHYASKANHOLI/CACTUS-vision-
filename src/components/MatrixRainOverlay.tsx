"use client";

import React, { useEffect, useRef } from "react";
import { useLab } from "@/components/LabProvider";

const RAIN_CHARS = "01@#%&$8Oo+=*/\\|_:;CACTUSVISION";

export function MatrixRainOverlay() {
  const { matrixActive, stopMatrix, theme, reducedMotion } = useLab();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!matrixActive || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const colW = 16;
    const cols = Math.ceil(width / colW);
    const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));

    let rafId = 0;
    let last = 0;

    const tick = (now: number) => {
      if (now - last > 38) {
        last = now;
        ctx.fillStyle = "rgba(3, 3, 3, 0.14)";
        ctx.fillRect(0, 0, width, height);
        ctx.font = '600 13px "JetBrains Mono", monospace';
        const headColor = "#F5F5F5";
        const trailColor =
          theme === "monochrome" ? "#A8A8A0" : theme === "green" ? "#A3FF12" : "#B6FF35";

        for (let i = 0; i < cols; i++) {
          const ch = RAIN_CHARS[Math.floor(Math.random() * RAIN_CHARS.length)];
          const x = i * colW;
          const y = drops[i] * colW;
          ctx.fillStyle = Math.random() > 0.88 ? headColor : trailColor;
          ctx.fillText(ch, x, y);
          if (y > height && Math.random() > 0.97) {
            drops[i] = 0;
          } else {
            drops[i]++;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") stopMatrix();
    };
    window.addEventListener("keydown", onEsc);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onEsc);
    };
  }, [matrixActive, reducedMotion, stopMatrix, theme]);

  if (!matrixActive) return null;

  return (
    <div
      role="status"
      aria-label="ASCII matrix effect active"
      onClick={stopMatrix}
      className="fixed inset-0 z-[850] cursor-pointer"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          stopMatrix();
        }}
        className="fixed bottom-6 right-6 border border-[var(--accent)] bg-[#050505]/90 px-4 py-2 font-tech text-xs tracking-[0.16em] text-[var(--accent)]"
      >
        [ TERMINATE MATRIX // CLICK OR ESC ]
      </button>
    </div>
  );
}
