"use client";

import React, { useEffect, useRef } from "react";
import { BRAND } from "@/config/brand";
import { AsciiEyeEngine, type EyeExternalState } from "@/lib/ascii-eye-engine";
import { useLab } from "@/components/LabProvider";
import { LabSpecularButton } from "@/components/LabSpecularButton";
import DecryptedText from "@/components/DecryptedText";
import SplitText from "@/components/SplitText";
import { soundEngine } from "@/lib/audio";

export function AsciiEyeHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyLayerRef = useRef<HTMLDivElement>(null);

  const coordsTextRef = useRef<HTMLSpanElement>(null);
  const fpsTextRef = useRef<HTMLSpanElement>(null);
  const timeTextRef = useRef<HTMLSpanElement>(null);
  const pupilTextRef = useRef<HTMLSpanElement>(null);
  const stateTextRef = useRef<HTMLSpanElement>(null);

  const {
    bootPhase,
    bootDone,
    reducedMotion,
    theme,
    navGazeTargetRef,
    subscribeEyeCommands,
    scrollToSection,
  } = useLab();

  const extRef = useRef<EyeExternalState>({
    pointerX: 0,
    pointerY: 0,
    localPointerX: null,
    localPointerY: null,
    pointerInWindow: true,
    lastPointerActiveMs: 0,
    navTargetX: null,
    navTargetY: null,
    scrollClosure: 0,
    scrollDisperse: 0,
    bootOpen: 0,
    convergeProgress: 1,
    forcedSleep: false,
    theme: "obsidian",
    reducedMotion: false,
  });

  const engineRef = useRef<AsciiEyeEngine | null>(null);

  useEffect(() => {
    extRef.current.theme = theme;
    extRef.current.reducedMotion = reducedMotion;
  }, [theme, reducedMotion]);

  useEffect(() => {
    return subscribeEyeCommands((cmd) => {
      if (cmd === "sleep") {
        extRef.current.forcedSleep = true;
      } else if (cmd === "wake") {
        extRef.current.forcedSleep = false;
        extRef.current.lastPointerActiveMs = performance.now();
        extRef.current.bootOpen = 1;
      } else if (cmd === "blink") {
        engineRef.current?.triggerBlinkNow();
      } else if (cmd === "focus") {
        extRef.current.forcedSleep = false;
        extRef.current.lastPointerActiveMs = performance.now();
        engineRef.current?.triggerFocusPulse(performance.now());
      }
    });
  }, [subscribeEyeCommands]);

  useEffect(() => {
    const updateClock = () => {
      if (timeTextRef.current) {
        const now = new Date();
        timeTextRef.current.textContent = now.toLocaleTimeString([], {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      extRef.current.bootOpen = 1;
      extRef.current.convergeProgress = 1;
      return;
    }

    if (bootPhase === "typing") {
      extRef.current.bootOpen = 0;
      extRef.current.convergeProgress = 0.08;
      return;
    }

    if (bootPhase === "converging") {
      const start = performance.now();
      const duration = 880;
      let raf = 0;
      const anim = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        extRef.current.convergeProgress = p;
        extRef.current.bootOpen = 0;
        if (p < 1) raf = requestAnimationFrame(anim);
      };
      raf = requestAnimationFrame(anim);
      return () => cancelAnimationFrame(raf);
    }

    if (bootPhase === "ready") {
      extRef.current.convergeProgress = 1;
      if (extRef.current.bootOpen < 0.99) {
        const startVal = extRef.current.bootOpen;
        const start = performance.now();
        const duration = 820;
        let raf = 0;
        const openAnim = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          extRef.current.bootOpen = startVal + (1 - startVal) * eased;
          if (p < 1) raf = requestAnimationFrame(openAnim);
        };
        raf = requestAnimationFrame(openAnim);
        return () => cancelAnimationFrame(raf);
      }
    }
  }, [bootPhase, bootDone, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvasBoxRef.current;
    const section = sectionRef.current;
    if (!canvas || !box || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!engineRef.current) {
      engineRef.current = new AsciiEyeEngine(() => soundEngine.playBlink());
    }
    extRef.current.lastPointerActiveMs = performance.now();
    const engine = engineRef.current;
    let isVisible = true;
    let rafId = 0;

    const handleResize = () => {
      const rect = box.getBoundingClientRect();
      engine.resize(rect.width, rect.height, window.innerWidth < 640);
    };
    handleResize();

    const ro = new ResizeObserver(handleResize);
    ro.observe(box);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(section);

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = box.getBoundingClientRect();
      const eyeCx = rect.left + rect.width / 2;
      const eyeCy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (clientX - eyeCx) / (window.innerWidth * 0.48)));
      const ny = Math.max(-1, Math.min(1, (clientY - eyeCy) / (window.innerHeight * 0.45)));

      extRef.current.pointerX = nx;
      extRef.current.pointerY = ny;
      extRef.current.pointerInWindow = true;
      extRef.current.lastPointerActiveMs = performance.now();
      extRef.current.forcedSleep = false;

      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        extRef.current.localPointerX = ((clientX - rect.left) / rect.width) * 2 - 1;
        extRef.current.localPointerY = ((clientY - rect.top) / rect.height) * 2 - 1;
      } else {
        extRef.current.localPointerX = null;
        extRef.current.localPointerY = null;
      }

      // Subtle parallax separation between eye plane & typography plane
      if (!reducedMotion) {
        box.style.transform = `translate3d(${(nx * 5).toFixed(2)}px, ${(ny * 3.5).toFixed(2)}px, 0)`;
        if (copyLayerRef.current) {
          copyLayerRef.current.style.transform = `translate3d(${(nx * -3.5).toFixed(2)}px, ${(ny * -2.5).toFixed(2)}px, 0)`;
        }
      }

      if (coordsTextRef.current) {
        coordsTextRef.current.textContent = `X:${String(Math.round(clientX)).padStart(4, "0")} Y:${String(Math.round(clientY)).padStart(4, "0")}`;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updatePointerFromClient(t.clientX, t.clientY);
    };

    const onKeyActivity = () => {
      extRef.current.lastPointerActiveMs = performance.now();
      extRef.current.forcedSleep = false;
    };

    const onPointerLeave = () => {
      extRef.current.pointerInWindow = false;
      extRef.current.localPointerX = null;
      extRef.current.localPointerY = null;
      box.style.transform = "translate3d(0, 0, 0)";
      if (copyLayerRef.current) {
        copyLayerRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    };

    const onScroll = () => {
      const heroH = Math.max(400, section.offsetHeight);
      const frac = Math.max(0, Math.min(1, window.scrollY / (heroH * 0.85)));
      extRef.current.scrollClosure = frac < 0.45 ? frac * 0.55 : Math.max(0, (1 - frac) * 0.25);
      extRef.current.scrollDisperse = Math.max(0, (frac - 0.35) / 0.65);
    };
    onScroll();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKeyActivity, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    const loop = (now: number) => {
      if (!document.hidden && isVisible) {
        const navTarget = navGazeTargetRef.current;
        extRef.current.navTargetX = navTarget ? navTarget.x : null;
        extRef.current.navTargetY = navTarget ? navTarget.y : null;

        engine.stepAndRender(ctx, canvas, now, extRef.current, (m) => {
          if (fpsTextRef.current) {
            fpsTextRef.current.textContent = `${String(m.fps).padStart(2, "0")} FPS`;
          }
          if (pupilTextRef.current) {
            pupilTextRef.current.textContent = `PUPIL:${Math.round(m.pupilRatio * 100)}%`;
          }
          if (stateTextRef.current) {
            stateTextRef.current.textContent = m.state;
          }
        });
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    loop(performance.now());

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchMove);
      window.removeEventListener("keydown", onKeyActivity);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, [navGazeTargetRef, reducedMotion]);

  const handleEyeClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = canvasBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    extRef.current.forcedSleep = false;
    extRef.current.lastPointerActiveMs = performance.now();
    engineRef.current?.triggerClick(nx, ny, performance.now());
    soundEngine.playClick();
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-label="CACTUS VISION Interactive Observing Eye"
      className="relative z-20 flex min-h-[calc(100dvh-72px)] flex-col justify-between bg-[#030303] pt-3 sm:pt-5 pb-4 sm:pb-5 px-4 sm:px-8 lg:px-12 border-b border-white/[0.1]"
    >
      {/* Minimal Obsidian Telemetry Strip */}
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between font-tech text-fluid-label tracking-[0.18em] text-[#858585] uppercase">
        <span>OPTIC_SPECIMEN {"//"} 00-GEN</span>
        <span className="hidden md:inline">OBSIDIAN EDITION · PASSIVE TRACKING</span>
        <span>REV 2026.12</span>
      </div>

      {/* Central Eye + SplitText Typography carefully balanced inside 100dvh */}
      <div className="my-auto flex flex-col items-center justify-center py-1">
        <div
          ref={canvasBoxRef}
          onClick={handleEyeClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              extRef.current.forcedSleep = false;
              engineRef.current?.triggerClick(0, 0, performance.now());
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Interactive Observing ASCII Eye — tracks cursor, ripples green on pupil focus, click for contraction scatter sequence"
          className="group relative w-[93vw] sm:w-[82vw] md:w-[76vw] max-w-[1140px] aspect-[1.7/1] sm:aspect-[2.55/1] max-h-[38dvh] cursor-pointer select-none bg-[#030303] will-change-transform transition-transform duration-150"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>

        {/* Hero Typography (SplitText animates cleanly once eye opens) */}
        <div
          ref={copyLayerRef}
          className="mt-3 sm:mt-4 flex max-w-4xl flex-col items-center text-center will-change-transform transition-transform duration-150"
        >
          <div className="font-tech text-fluid-label tracking-[0.28em] text-[#858585] uppercase">
            <DecryptedText
              text={BRAND.name}
              animateOn="view"
              sequential={true}
              speed={22}
              maxIterations={6}
              scrambleColor="#B6FF35"
              className="text-[#D4D4D4]"
              encryptedClassName="text-[#B6FF35]"
            />
          </div>

          {bootDone ? (
            <SplitText
              text={BRAND.tagline}
              tag="h1"
              splitType="words"
              trigger="load"
              delay={90}
              duration={0.95}
              ease="expo.out"
              from={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              to={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="mt-1.5 font-display text-fluid-hero font-semibold text-[#F5F5F5] uppercase"
            />
          ) : (
            <h1 className="mt-1.5 font-display text-fluid-hero font-semibold text-[#F5F5F5] uppercase opacity-0">
              {BRAND.tagline}
            </h1>
          )}

          <p className="mt-2 max-w-2xl font-sans-body text-fluid-body text-[#858585]">
            {BRAND.summary}{" "}
            <span className="text-[#D4D4D4]">{BRAND.secondaryTagline}</span>
          </p>

          <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-5">
            <LabSpecularButton onClick={() => scrollToSection("models")}>
              Explore Models ↗
            </LabSpecularButton>

            <a
              href={BRAND.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor-label="SOURCE"
              className="cursor-target green-underline inline-flex items-center gap-2 px-3 py-2 min-h-[44px] font-tech text-fluid-label tracking-[0.14em] text-[#D4D4D4] hover:text-[#F5F5F5] uppercase transition-colors"
            >
              <span>View GitHub ↗</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 sm:grid-cols-3 items-center gap-2.5 pt-3 sm:pr-36 border-t border-white/[0.1] font-tech text-fluid-label tracking-[0.14em] uppercase">
        <div className="flex items-center justify-center sm:justify-start gap-2 text-[#F5F5F5]">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full bg-[#B6FF35] animate-cactus-blink"
          />
          <span ref={stateTextRef} className="text-[#B6FF35]">
            TRACKING
          </span>
          <span className="hidden md:inline text-[#858585]">·</span>
          <span ref={pupilTextRef} className="hidden md:inline text-[#858585]">
            PUPIL:26%
          </span>
        </div>

        <div className="flex justify-center">
          <a
            href="#models"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("models");
            }}
            className="cursor-target inline-flex flex-col items-center gap-0.5 px-3 py-1 text-[#858585] hover:text-[#F5F5F5] transition-colors"
            aria-label="Scroll down to Model Exhibition"
          >
            <span className="font-ascii text-[10px] leading-none tracking-[0.25em]">SCROLL</span>
            <span className="font-ascii text-xs leading-none text-[#B6FF35] animate-bounce motion-reduce:animate-none">
              v v v
            </span>
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-1 text-[#858585] tabular-nums">
          <span ref={coordsTextRef}>X:0000 Y:0000</span>
          <span ref={timeTextRef} className="hidden min-[380px]:inline">00:00:00</span>
          <span ref={fpsTextRef} className="text-[#D4D4D4]">
            60 FPS
          </span>
        </div>
      </div>
    </section>
  );
}
