"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

/**
 * Interactive Sprout pixel-art cactus mascot.
 * Preserves the exact official sprite artwork while layering:
 *  - Subtle idle bob + pixel shadow beneath shoes
 *  - Natural blink shutter sweep
 *  - Cursor-responsive camera-lens pupil & specular ring
 *  - Interactive wave + brief pixel reconstruction burst on click / success
 */
export function SproutMascot({
  imageSrc,
  alt,
  forceWave = false,
  compact = false,
}: {
  imageSrc: string;
  alt: string;
  forceWave?: boolean;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const [waving, setWaving] = useState(forceWave);
  const [reconstructing, setReconstructing] = useState(false);
  const { reducedMotion } = useLab();

  const isWaving = forceWave || waving;

  // Idle float, cursor-tracking camera lens, natural blink & periodic autonomous wave
  useEffect(() => {
    if (reducedMotion) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const eyeCx = rect.left + rect.width * 0.49;
      const eyeCy = rect.top + rect.height * 0.34;
      const dx = (e.clientX - eyeCx) / 280;
      const dy = (e.clientY - eyeCy) / 280;
      const mag = Math.hypot(dx, dy);
      const maxOffset = compact ? 5 : 7;
      if (mag > 1) {
        targetX = (dx / mag) * maxOffset;
        targetY = (dy / mag) * maxOffset;
      } else {
        targetX = dx * maxOffset;
        targetY = dy * maxOffset;
      }
    };

    const tick = (now: number) => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      if (pupilRef.current) {
        pupilRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
      }

      // Subtle GPU idle breath + ground shadow scale
      const bob = Math.sin(now * 0.0026) * 2.5;
      if (bodyRef.current) {
        bodyRef.current.style.transform = `translate3d(0, ${bob.toFixed(2)}px, 0)`;
      }
      if (shadowRef.current) {
        const s = 1 - bob * 0.022;
        shadowRef.current.style.transform = `scaleX(${s.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    let blinkTimeout: number;
    const scheduleBlink = () => {
      blinkTimeout = window.setTimeout(() => {
        if (lidRef.current) {
          lidRef.current.style.transform = "scaleY(1)";
          window.setTimeout(() => {
            if (lidRef.current) lidRef.current.style.transform = "scaleY(0)";
          }, 135);
        }
        scheduleBlink();
      }, 3400 + Math.random() * 3400);
    };
    scheduleBlink();

    const waveInterval = window.setInterval(() => {
      setWaving(true);
      window.setTimeout(() => setWaving(false), 1100);
    }, 6600);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.clearTimeout(blinkTimeout);
      window.clearInterval(waveInterval);
    };
  }, [compact, reducedMotion]);

  const triggerWave = () => {
    if (reducedMotion) return;
    soundEngine.playBlink();
    setWaving(true);
    setReconstructing(true);
    if (lidRef.current) {
      lidRef.current.style.transform = "scaleY(1)";
      window.setTimeout(() => {
        if (lidRef.current) lidRef.current.style.transform = "scaleY(0)";
      }, 135);
    }
    window.setTimeout(() => setReconstructing(false), 420);
    window.setTimeout(() => setWaving(false), 1100);
  };

  return (
    <div
      ref={containerRef}
      onClick={triggerWave}
      onMouseEnter={() => {
        setWaving(true);
        soundEngine.playHover();
      }}
      onMouseLeave={() => setWaving(false)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerWave();
        }
      }}
      aria-label="Interactive Sprout mascot — tracks cursor, blinks naturally, click to wave and reconstruct"
      className={`relative mx-auto flex flex-col items-center justify-center border border-[#262626] bg-[#070707] p-4 select-none cursor-pointer group ${
        compact
          ? "h-[190px] w-[190px]"
          : "h-[300px] w-[300px] sm:h-[340px] sm:w-[340px]"
      }`}
    >
      {!compact && (
        <>
          <div className="pointer-events-none absolute top-2.5 left-3 font-tech text-[10px] tracking-[0.16em] text-[#A3A3A3]">
            MASCOT {"//"} SPROUT_01
          </div>
          <div className="pointer-events-none absolute top-2.5 right-3 font-tech text-[10px] tracking-[0.16em] text-[var(--accent)]">
            {isWaving ? "WAVING" : "TRACKING"}
          </div>
        </>
      )}

      {/* Animated idle float + wave pivot */}
      <div
        ref={bodyRef}
        className={`relative transition-transform duration-300 ${
          compact ? "h-[126px] w-[126px]" : "h-[224px] w-[224px] sm:h-[252px] sm:w-[252px]"
        }`}
      >
        <div
          className={`relative h-full w-full transition-transform duration-300 ${
            isWaving && !reducedMotion
              ? "-rotate-6 scale-[1.04]"
              : "rotate-0 scale-100"
          }`}
        >
          <img
            src={imageSrc}
            alt={alt}
            className={`h-full w-full object-contain transition-opacity duration-200 ${
              reconstructing ? "opacity-55" : "opacity-100"
            }`}
            style={{ imageRendering: "pixelated" }}
          />

          {/* Pixel reconstruction sparkle overlay */}
          {reconstructing && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-6 grid-rows-6 gap-1 p-2"
            >
              {Array.from({ length: 18 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[var(--accent)]/40 animate-ping"
                  style={{
                    gridColumnStart: ((idx * 5) % 6) + 1,
                    gridRowStart: ((idx * 3) % 6) + 1,
                    animationDuration: "320ms",
                  }}
                />
              ))}
            </div>
          )}

          {/* Optical lens pupil tracking overlay aligned inside Sprout's lens socket */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[38.2%] top-[24.2%] h-[23%] w-[23%] overflow-hidden rounded-full"
          >
            <div
              ref={pupilRef}
              className="relative h-full w-full flex items-center justify-center will-change-transform [container-type:inline-size]"
            >
              <span className="whitespace-pre bg-black font-mono text-[clamp(6px,10cqw,14px)] leading-none text-[var(--accent)]">
                {["  #@@@#  ", " @     @ ", "@  *    @", " @     @ ", "  #@@@#  "].join("\n")}
              </span>
            </div>

            {/* Blink shutter wipe */}
            <div
              ref={lidRef}
              className="absolute inset-0 bg-[#1B4D1A] origin-top transition-transform duration-100"
              style={{ transform: "scaleY(0)" }}
            />
          </div>

          {/* Animated wave pixel burst beside waving hand */}
          {isWaving && !reducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[7%] top-[28%] font-ascii text-[10px] leading-none text-[var(--accent)] animate-bounce"
            >
              \o/
            </div>
          )}
        </div>
      </div>

      {/* Subtle pixelated drop shadow beneath shoes */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className={`mt-1 h-2 bg-black/75 border-b border-[var(--accent)]/20 transition-transform ${
          compact ? "w-20" : "w-32 sm:w-36"
        }`}
        style={{
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.85)",
          imageRendering: "pixelated",
        }}
      />

      {!compact && (
        <div className="pointer-events-none mt-2 flex w-full items-center justify-between font-tech text-[10px] tracking-[0.14em] text-[#A3A3A3]">
          <span>CAMERA-LENS EYE</span>
          <span>[ CLICK TO RECONSTRUCT ]</span>
        </div>
      )}
    </div>
  );
}
