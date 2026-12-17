"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

const BOOT_LINES = [
  "> INITIALISING CACTUS VISION",
  "> LOADING VISUAL MODULES",
  "> RENDERING ASCII ENGINE",
  "> SYSTEM READY_",
];

const BOOT_OFFSETS = BOOT_LINES.reduce<number[]>((acc, _, idx) => {
  acc.push(idx === 0 ? 0 : acc[idx - 1] + BOOT_LINES[idx - 1].length + 1);
  return acc;
}, []);

const TOTAL_BOOT_CHARS = BOOT_LINES.join("\n").length;

export function BootSequence() {
  const { bootPhase, bootDone, skipBoot } = useLab();
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (bootDone || bootPhase !== "typing") return;

    const start = performance.now();
    const duration = 1350;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setCharCount(Math.floor(p * TOTAL_BOOT_CHARS));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [bootDone, bootPhase]);

  useEffect(() => {
    if (bootDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        skipBoot();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bootDone, skipBoot]);

  const effectiveCount = bootPhase === "converging" ? TOTAL_BOOT_CHARS : charCount;

  const visibleLines = useMemo(
    () =>
      BOOT_LINES.map((line, idx) => {
        const available = Math.max(0, effectiveCount - BOOT_OFFSETS[idx]);
        return line.slice(0, available);
      }),
    [effectiveCount]
  );

  if (bootDone) return null;

  const isConverging = bootPhase === "converging";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="System initialization boot sequence"
      className={`fixed inset-0 z-[900] flex flex-col justify-between bg-[#050505]/95 p-6 sm:p-10 transition-opacity duration-500 ${
        isConverging ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between font-tech text-[11px] tracking-[0.2em] text-[#737373]">
        <span>CACTUS_OS // BOOT_LOADER v0.4.2</span>
        <span>MEM: 8MB PSRAM · 16MB FLASH</span>
      </div>

      <div className="mx-auto w-full max-w-2xl border border-[#1A1A1A] bg-[#070707]/90 p-6 sm:p-8 font-ascii">
        <div className="mb-4 flex items-center gap-2 text-[11px] tracking-[0.16em] text-[#737373]">
          <span className="inline-block h-2 w-2 bg-[var(--accent)]" />
          <span>BOOT_CONSOLE // TTY0</span>
        </div>

        <pre className="whitespace-pre-wrap text-sm sm:text-base leading-8 tracking-[0.04em] text-[#F2F2ED]">
          {visibleLines.map((line, i) => {
            if (!line && i > 0 && visibleLines[i - 1].length === 0) return null;
            const isLastVisible =
              i === visibleLines.length - 1 ||
              (visibleLines[i + 1] === "" && line.length > 0);
            return (
              <div
                key={BOOT_LINES[i]}
                className={
                  i === BOOT_LINES.length - 1 && line.includes("READY")
                    ? "text-[var(--accent)]"
                    : "text-[#F2F2ED]"
                }
              >
                {line.replace("_", "")}
                {isLastVisible && (
                  <span className="inline-block ml-0.5 w-2.5 h-4 align-middle bg-[var(--accent)] animate-terminal-blink" />
                )}
              </div>
            );
          })}
        </pre>
      </div>

      <div className="flex items-center justify-between">
        <span className="font-tech text-[11px] tracking-[0.16em] text-[#737373]">
          INIT SEQUENCE &lt; 3.0S · PRESS ESC OR ENTER TO SKIP
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            skipBoot();
          }}
          className="border border-[#2B2B2B] bg-[#0A0A0A] px-4 py-2 min-h-[44px] font-tech text-xs tracking-[0.16em] text-[#F2F2ED] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
        >
          [ SKIP INTRO ↵ ]
        </button>
      </div>
    </div>
  );
}
