"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw } from "lucide-react";
import { LOGO_PALETTE, OFFICIAL_LOGO_MATRIX } from "@/config/brand";
import { useLab, type LogoMaterialMode } from "@/components/LabProvider";
import DecryptedText from "@/components/DecryptedText";
import ScrollReveal from "@/components/ScrollReveal";
import ScrollFloat from "@/components/ScrollFloat";
import MetallicPaint from "@/components/MetallicPaint";
import { soundEngine } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

interface LogoCell {
  gx: number;
  gy: number;
  color: string;
  char: string;
  sx: number;
  sy: number;
}

const CHARS_BY_TYPE: Record<string, string> = {
  W: "@",
  "1": "#",
  "2": "%",
  "3": "+",
};

const MATERIAL_MODES: Array<{ id: LogoMaterialMode; label: string }> = [
  { id: "ascii", label: "ASCII" },
  { id: "pixel", label: "PIXEL" },
  { id: "chrome", label: "CHROME" },
];

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chromeLayerRef = useRef<HTMLDivElement>(null);
  const stageLabelRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const progressObj = useRef({ value: 0 });
  const replayTweenRef = useRef<gsap.core.Tween | null>(null);

  const {
    reducedMotion,
    theme,
    logoModeOverride,
    setLogoModeOverride,
    logoReplayCounter,
  } = useLab();

  const [webgl2Supported, setWebgl2Supported] = useState(false);
  const [sectionInView, setSectionInView] = useState(false);
  const [chromeActive, setChromeActive] = useState(false);
  const [activeStage, setActiveStage] = useState<LogoMaterialMode>("ascii");
  const [replaying, setReplaying] = useState(false);
  const lastStageRef = useRef<LogoMaterialMode>("ascii");
  const lastChromeActiveRef = useRef(false);
  const drawLogoState = useRef<(p: number) => void>(() => {});

  // Detect WebGL2 availability strictly on client mount via rAF
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const testCanvas = document.createElement("canvas");
        const ok = Boolean(testCanvas.getContext("webgl2"));
        setWebgl2Supported(ok);
      } catch {
        setWebgl2Supported(false);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Pause off-screen MetallicPaint GPU work via IntersectionObserver
  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setSectionInView(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        setSectionInView(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Build particle cells from exact 25x42 OFFICIAL_LOGO_MATRIX and bind 3-stage renderer
  useEffect(() => {
    const container = stageBoxRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cells: LogoCell[] = [];
    OFFICIAL_LOGO_MATRIX.forEach((row, gy) => {
      for (let gx = 0; gx < row.length; gx++) {
        const code = row[gx];
        if (code === ".") continue;
        const seed1 = Math.sin(gx * 41.3 + gy * 97.1) * 43758.5453;
        const seed2 = Math.sin(gx * 83.7 + gy * 19.9) * 43758.5453;
        const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
        const dist = 0.35 + (seed2 - Math.floor(seed2)) * 1.05;
        cells.push({
          gx,
          gy,
          color: LOGO_PALETTE[code],
          char: CHARS_BY_TYPE[code] || "#",
          sx: Math.cos(angle) * dist,
          sy: Math.sin(angle) * dist,
        });
      }
    });

    const accent =
      theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";

    const draw = (p: number) => {
      const clampedP = Math.max(0, Math.min(1, p));
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, rect.width);
      const h = Math.max(300, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Compute stage (0..0.34 ASCII -> 0.34..0.72 PIXEL -> 0.72..1.00 CHROME)
      const stage: LogoMaterialMode =
        clampedP < 0.34 ? "ascii" : clampedP < 0.72 ? "pixel" : "chrome";

      if (lastStageRef.current !== stage) {
        lastStageRef.current = stage;
        setActiveStage(stage);
      }

      const chromeOpacity =
        stage === "chrome" ? Math.min(1, (clampedP - 0.72) / 0.2) : 0;
      const isChromeNow = chromeOpacity > 0.04;
      if (lastChromeActiveRef.current !== isChromeNow) {
        lastChromeActiveRef.current = isChromeNow;
        setChromeActive(isChromeNow);
      }

      if (chromeLayerRef.current) {
        chromeLayerRef.current.style.opacity = chromeOpacity.toFixed(3);
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(Math.round(clampedP * 100)).padStart(3, "0")}%`;
      }
      if (stageLabelRef.current) {
        stageLabelRef.current.textContent =
          stage === "ascii"
            ? "STAGE 01 // DIGITAL ORIGIN"
            : stage === "pixel"
              ? "STAGE 02 // RECONSTRUCTION (25×42)"
              : "STAGE 03 // LIQUID TITANIUM";
      }

      // Fade out canvas cleanly beneath Chrome materialization layer
      const canvasAlpha = 1 - chromeOpacity * 0.92;
      if (canvasAlpha <= 0.02) return;

      // Assembly curve reaches crisp completion by p = 0.68
      const assembleT = Math.min(1, clampedP / 0.68);
      const eased = 1 - Math.pow(1 - assembleT, 3);

      const cellSize = Math.min((w * 0.56) / 25, (h * 0.76) / 42);
      const logoW = cellSize * 25;
      const logoH = cellSize * 42;
      const ox = (w - logoW) / 2;
      const oy = (h - logoH) / 2;

      ctx.font = `600 ${Math.max(8, Math.round(cellSize * 0.95))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const targetX = ox + c.gx * cellSize;
        const targetY = oy + c.gy * cellSize;
        const startX = targetX + c.sx * w * 0.4;
        const startY = targetY + c.sy * h * 0.36;

        const x = startX + (targetX - startX) * eased;
        const y = startY + (targetY - startY) * eased;

        if (eased > 0.78) {
          const sqAlpha = Math.min(1, (eased - 0.78) / 0.22);
          ctx.globalAlpha = (1 - sqAlpha * 0.96) * canvasAlpha;
          ctx.fillStyle = c.color;
          ctx.fillText(c.char, x + cellSize * 0.5, y + cellSize * 0.5);

          ctx.globalAlpha = sqAlpha * canvasAlpha;
          ctx.fillStyle = c.color;
          ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(cellSize), Math.ceil(cellSize));
        } else {
          ctx.globalAlpha = (0.28 + eased * 0.72) * canvasAlpha;
          ctx.fillStyle = eased < 0.45 && i % 7 === 0 ? accent : c.color;
          ctx.fillText(c.char, x + cellSize * 0.5, y + cellSize * 0.5);
        }
      }

      ctx.globalAlpha = 1;
    };

    drawLogoState.current = draw;

    if (reducedMotion) {
      progressObj.current.value = logoModeOverride === "ascii" ? 0.12 : logoModeOverride === "pixel" ? 0.68 : 1;
      draw(progressObj.current.value);
      return;
    }

    if (logoModeOverride) {
      const targetP =
        logoModeOverride === "ascii" ? 0.1 : logoModeOverride === "pixel" ? 0.68 : 1;
      replayTweenRef.current?.kill();
      replayTweenRef.current = gsap.to(progressObj.current, {
        value: targetP,
        duration: 0.55,
        ease: "power2.out",
        onUpdate: () => draw(progressObj.current.value),
      });
      return () => {
        replayTweenRef.current?.kill();
      };
    }

    draw(progressObj.current.value || 0);

    const ctxGsap = gsap.context(() => {
      gsap.to(progressObj.current, {
        value: 1,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          end: "center 32%",
          scrub: 0.45,
          onUpdate: () => draw(progressObj.current.value),
        },
      });
    }, sectionRef);

    const onResize = () => draw(progressObj.current.value);
    window.addEventListener("resize", onResize);

    return () => {
      replayTweenRef.current?.kill();
      window.removeEventListener("resize", onResize);
      ctxGsap.revert();
    };
  }, [logoModeOverride, reducedMotion, theme]);

  const handleReplay = useCallback(() => {
    soundEngine.playClick();
    setLogoModeOverride(null);
    if (reducedMotion) return;
    replayTweenRef.current?.kill();
    setReplaying(true);
    progressObj.current.value = 0;
    drawLogoState.current(0);
    replayTweenRef.current = gsap.to(progressObj.current, {
      value: 1,
      duration: 1.5,
      ease: "power2.out",
      onUpdate: () => drawLogoState.current(progressObj.current.value),
      onComplete: () => setReplaying(false),
    });
  }, [reducedMotion, setLogoModeOverride]);

  // Listen to terminal `replay` command counter
  const lastReplayCountRef = useRef(logoReplayCounter);
  useEffect(() => {
    if (logoReplayCounter === lastReplayCountRef.current) return;
    lastReplayCountRef.current = logoReplayCounter;
    handleReplay();
  }, [handleReplay, logoReplayCounter]);

  const selectManualMode = (mode: LogoMaterialMode) => {
    soundEngine.playClick();
    setLogoModeOverride(logoModeOverride === mode ? null : mode);
  };

  const currentStage = logoModeOverride ?? activeStage;
  const shouldRenderWebglChrome = webgl2Supported && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-labelledby="about-heading"
      className="relative z-10 border-b border-[var(--border)] px-4 sm:px-8 lg:px-12 py-24 sm:py-32 overflow-x-clip"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4 font-tech text-xs tracking-[0.2em] text-[#858585] uppercase">
          <span>[ ABOUT // PHILOSOPHY ]</span>
          <span>INDEPENDENT OPEN-SOURCE RESEARCH LAB</span>
        </div>

        {/* Asymmetrical 45% Left Editorial / 55% Right Floating Liquid Metal Sculpture */}
        <div className="grid grid-cols-1 lg:grid-cols-[45fr_55fr] gap-12 lg:gap-16 items-center">
          {/* Left 45%: Editorial Typography + Concise Philosophy */}
          <div className="space-y-6">
            <div className="font-tech text-xs tracking-[0.24em] text-[#858585] uppercase">
              <DecryptedText
                text="CACTUS VISION"
                animateOn="view"
                sequential={true}
                speed={24}
                maxIterations={6}
                scrambleColor="#B6FF35"
                className="text-[#F5F5F5]"
                encryptedClassName="text-[var(--accent)]"
              />
            </div>

            <h2 id="about-heading" className="uppercase">
              <ScrollFloat
                containerClassName="!my-0 !text-left !overflow-visible"
                textClassName="!font-display !font-semibold !text-left !tracking-[-0.03em] !leading-[1.02] !text-[clamp(36px,4.5vw,76px)] text-[#F5F5F5]"
                distance={24}
                stretch={1.08}
                stagger={0.014}
                scrollStart="top 95%"
                scrollEnd="top 62%"
              >
                WE BUILD VISION
              </ScrollFloat>
              <ScrollFloat
                containerClassName="!my-0 !text-left !overflow-visible"
                textClassName="!font-display !font-semibold !text-left !tracking-[-0.03em] !leading-[1.02] !text-[clamp(36px,4.5vw,76px)] text-[#858585]"
                distance={28}
                stretch={1.08}
                stagger={0.014}
                scrollStart="top 95%"
                scrollEnd="top 58%"
              >
                FOR SMALL MACHINES.
              </ScrollFloat>
            </h2>

            <ScrollReveal
              as="p"
              baseOpacity={0.3}
              baseRotation={0}
              enableBlur={false}
              baseOffset={10}
              stagger={0.02}
              mode="enter"
              duration={0.45}
              containerClassName="!my-0"
              textClassName="!font-sans-body !text-base sm:!text-lg !font-normal !leading-relaxed text-[#F5F5F5]"
            >
              CACTUS VISION is an independent open-source engineering initiative exploring how intelligent visual computing can operate reliably on affordable, compact, and low-power hardware.
            </ScrollReveal>

            <ScrollReveal
              as="p"
              baseOpacity={0.3}
              baseRotation={0}
              enableBlur={false}
              baseOffset={10}
              stagger={0.018}
              mode="enter"
              duration={0.5}
              containerClassName="!my-0"
              textClassName="!font-sans-body !text-sm sm:!text-base !font-normal !leading-relaxed text-[#858585]"
            >
              Instead of assuming abundant cloud GPUs and continuous bandwidth, we measure every DMA buffer, flash partition, and tensor dimension directly on microcontroller silicon.
            </ScrollReveal>

            <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-6 border-t border-[var(--border)] font-tech">
              <div>
                <div className="text-[10px] tracking-[0.18em] text-[#858585]">COMPUTE TARGET</div>
                <div className="mt-1 text-sm text-[#F5F5F5]">SUB-WATT MCU</div>
              </div>
              <div>
                <div className="text-[10px] tracking-[0.18em] text-[#858585]">GOVERNANCE</div>
                <div className="mt-1 text-sm text-[#F5F5F5]">MIT + OPEN WEIGHTS</div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-[10px] tracking-[0.18em] text-[#858585]">STANDARD</div>
                <div className="mt-1 text-sm text-[var(--accent)]">MEASURED, NOT CLAIMED</div>
              </div>
            </div>
          </div>

          {/* Right 55%: Borderless Negative-Space Liquid Metal Cactus Stage */}
          <div className="flex flex-col items-center space-y-5">
            <div className="flex w-full max-w-[540px] items-center justify-between font-tech text-[10px] tracking-[0.18em] text-[#858585] uppercase">
              <span ref={stageLabelRef}>STAGE 01 // DIGITAL ORIGIN</span>
              <span>
                CONVERGENCE: <span ref={pctRef} className="text-[var(--accent)]">000%</span>
              </span>
            </div>

            <div
              ref={stageBoxRef}
              data-cursor-label="LIQUID CACTUS"
              className="cursor-target relative flex h-[360px] sm:h-[460px] w-full max-w-[540px] items-center justify-center overflow-hidden"
            >
              {/* Restrained green environmental reflection in negative space */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    theme === "monochrome"
                      ? "radial-gradient(circle at 50% 50%, rgba(245,245,245,0.08), transparent 62%)"
                      : "radial-gradient(circle at 50% 50%, rgba(182,255,53,0.10), rgba(212,212,212,0.04) 36%, transparent 66%)",
                }}
              />

              {/* Stage 01 & Stage 02: ASCII Origin -> 25x42 Pixel Cactus Reconstruction Canvas */}
              <canvas
                ref={canvasRef}
                aria-label="Scroll-driven three-stage transformation from scattered ASCII characters to 25x42 pixel silhouette to Liquid Titanium cactus sculpture"
                className="relative z-10 h-full w-full"
              />

              {/* Stage 03: Liquid Titanium Sculpture inside exact original cactus silhouette */}
              <div
                ref={chromeLayerRef}
                aria-hidden={!chromeActive}
                className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center transition-transform duration-300"
              >
                {shouldRenderWebglChrome ? (
                  <MetallicPaint
                    imageSrc="/logo.svg"
                    color="#E8ECEA"
                    backgroundColor="transparent"
                    density={2.4}
                    softness={0.14}
                    dispersion={0.22}
                    distortion={0.075}
                    edgeBend={0.55}
                    angle={68}
                    speed={0.85}
                    scale={0.76}
                    mouseTilt={0.6}
                    intro={false}
                    paused={!sectionInView || !chromeActive}
                    className="h-full w-full"
                  />
                ) : (
                  /* Static high-contrast fallback when WebGL2 unavailable or reduced motion */
                  <img
                    src="/logo.svg"
                    alt="CACTUS VISION official 25x42 pixel cactus logo"
                    className="h-[74%] w-auto object-contain"
                    style={{
                      imageRendering: "pixelated",
                      filter:
                        "contrast(1.35) drop-shadow(0 0 18px rgba(212,212,212,0.28))",
                    }}
                  />
                )}
              </div>
            </div>

            {/* Material Mode Switcher + Replay */}
            <div className="flex flex-wrap items-center justify-center gap-2 font-tech">
              {MATERIAL_MODES.map((m) => {
                const selected = currentStage === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectManualMode(m.id)}
                    aria-pressed={logoModeOverride === m.id}
                    className={`cursor-target border px-3.5 py-2 min-h-[40px] text-[10px] tracking-[0.16em] uppercase transition-colors ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                        : "border-[var(--border)] bg-[#070707] text-[#858585] hover:border-[#D4D4D4] hover:text-[#F5F5F5]"
                    }`}
                  >
                    [ {m.label} ]
                  </button>
                );
              })}

              {!reducedMotion && (
                <button
                  type="button"
                  onClick={handleReplay}
                  className="cursor-target inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#070707] px-3.5 py-2 min-h-[40px] text-[10px] tracking-[0.14em] text-[#858585] hover:border-[#D4D4D4] hover:text-[#F5F5F5] uppercase transition-colors"
                >
                  <RotateCcw className={`h-3 w-3 ${replaying ? "animate-spin" : ""}`} />
                  <span>REPLAY</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
