"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { RESEARCH_PILLARS } from "@/config/brand";
import { useLab } from "@/components/LabProvider";
import DecryptedText from "@/components/DecryptedText";
import MagicBento, { type MagicBentoItem } from "@/components/MagicBento";
import { soundEngine } from "@/lib/audio";

function NeuralExhibit({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useLab();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 320;
    const h = 110;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const layers = [
      [{ x: 36, y: 24 }, { x: 36, y: 55 }, { x: 36, y: 86 }],
      [{ x: 120, y: 18 }, { x: 120, y: 44 }, { x: 120, y: 68 }, { x: 120, y: 92 }],
      [{ x: 206, y: 26 }, { x: 206, y: 55 }, { x: 206, y: 84 }],
      [{ x: 286, y: 40 }, { x: 286, y: 70 }],
    ];

    let rafId = 0;
    let lastDraw = 0;

    const render = (now: number) => {
      if (document.hidden) {
        if (!reducedMotion) rafId = requestAnimationFrame(render);
        return;
      }
      if (!reducedMotion && now - lastDraw < (active ? 34 : 75)) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDraw = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const accent =
        theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
      const t = now * (active ? 0.0022 : 0.0009);

      // Synaptic edges
      ctx.lineWidth = 1;
      for (let l = 0; l < layers.length - 1; l++) {
        layers[l].forEach((a, i) => {
          layers[l + 1].forEach((b, j) => {
            ctx.strokeStyle = (i + j) % 2 === 0 ? "#202020" : "#151515";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            if ((i + j + l) % 3 === 0) {
              const p = (t * 0.65 + (l * 0.27 + i * 0.17 + j * 0.11)) % 1;
              const sx = a.x + (b.x - a.x) * p;
              const sy = a.y + (b.y - a.y) * p;
              ctx.font = '700 9px "JetBrains Mono", monospace';
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillStyle = active ? accent : "#4ADE80";
              ctx.fillText(p > 0.5 ? "1" : "*", sx, sy);
            }
          });
        });
      }

      // ASCII Neurons
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      layers.forEach((layer, li) => {
        layer.forEach((n, ni) => {
          const pulse = Math.sin(t * 2.1 - li * 0.9 + ni * 0.7);
          ctx.fillStyle = pulse > 0.35 ? accent : "#F5F5F5";
          ctx.fillText(pulse > 0.25 ? "@" : "O", n.x, n.y);
        });
      });

      if (!reducedMotion && active) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [active, reducedMotion, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Animated ASCII neural network exhibit"
      className="h-[110px] w-full border border-[var(--border)] bg-[#030303]"
    />
  );
}

function ResolutionSliderExhibit({
  onDragChange,
  large = false,
}: {
  onDragChange: (dragging: boolean) => void;
  large?: boolean;
}) {
  const [step, setStep] = useState(2);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useLab();

  const steps = [
    { label: "8 × 6", w: 8, h: 6, bytes: "96 B", patches: "48 px" },
    { label: "16 × 12", w: 16, h: 12, bytes: "384 B", patches: "192 px" },
    { label: "40 × 30", w: 40, h: 30, bytes: "2.4 KB", patches: "1,200 px" },
    { label: "160 × 120", w: 80, h: 60, bytes: "38.4 KB", patches: "19,200 px" },
  ] as const;

  const current = steps[step];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cw = large ? 480 : 320;
    const ch = large ? 220 : 100;
    canvas.width = cw;
    canvas.height = ch;
    ctx.clearRect(0, 0, cw, ch);

    const accent =
      theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";
    const cols = current.w;
    const rows = current.h;
    const pw = cw / cols;
    const ph = ch / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = (c / cols) * 2 - 1;
        const ny = (r / rows) * 2 - 1;
        const dist = Math.hypot(nx * 1.15, ny);
        const irisRing = Math.abs(dist - 0.52) < 0.16;
        const pupil = dist < 0.24;
        const lid = Math.abs(ny) < (1 - nx * nx * 0.85) * 0.78;

        if (!lid) {
          ctx.fillStyle = "#060606";
        } else if (pupil) {
          ctx.fillStyle = "#030303";
        } else if (irisRing) {
          ctx.fillStyle = (c + r) % 2 === 0 ? accent : "#4ADE80";
        } else {
          ctx.fillStyle = Math.abs(nx) > 0.68 ? "#454545" : "#D4D4D4";
        }
        ctx.fillRect(c * pw, r * ph, Math.ceil(pw), Math.ceil(ph));
      }
    }
  }, [current.h, current.w, large, theme]);

  return (
    <div className="space-y-3">
      <canvas
        ref={canvasRef}
        aria-label="Interactive camera resolution scaling demo"
        className={`w-full border border-[var(--border)] bg-[#030303] ${
          large ? "h-[160px] sm:h-[220px]" : "h-[100px]"
        }`}
      />
      <div className="flex items-center justify-between gap-3 font-tech text-[10px]">
        <label htmlFor="cv-res-slider" className="text-[#858585] uppercase whitespace-nowrap">
          GRID: <span className="text-[var(--accent)]">{current.label}</span>
        </label>
        <input
          id="cv-res-slider"
          type="range"
          min={0}
          max={3}
          step={1}
          value={step}
          onPointerDown={() => onDragChange(true)}
          onPointerUp={() => onDragChange(false)}
          onPointerCancel={() => onDragChange(false)}
          onBlur={() => onDragChange(false)}
          onChange={(e) => {
            soundEngine.playClick();
            setStep(Number(e.target.value));
          }}
          className="w-full accent-[var(--accent)] cursor-pointer"
        />
        <span className="text-[#F5F5F5] whitespace-nowrap">{current.bytes}</span>
      </div>
      {large && (
        <div className="grid grid-cols-3 gap-2 pt-1 font-tech text-[10px] text-[#858585] uppercase">
          <div className="border border-[#1E1E1E] bg-[#050505] px-2.5 py-2">
            <div>SAMPLE</div>
            <div className="text-[#D4D4D4] mt-0.5">{current.patches}</div>
          </div>
          <div className="border border-[#1E1E1E] bg-[#050505] px-2.5 py-2">
            <div>FORMAT</div>
            <div className="text-[#D4D4D4] mt-0.5">RGB565</div>
          </div>
          <div className="border border-[#1E1E1E] bg-[#050505] px-2.5 py-2">
            <div>DMA</div>
            <div className="text-[var(--accent)] mt-0.5">PSRAM</div>
          </div>
        </div>
      )}
    </div>
  );
}

function TinyMlMatrixExhibit({
  active,
  onDragChange,
}: {
  active: boolean;
  onDragChange: (dragging: boolean) => void;
}) {
  const [compressed, setCompressed] = useState(50);
  const [dragging, setDragging] = useState(false);
  const rows = 5;
  const cols = 16;
  const activeCols = Math.max(4, Math.round(cols * (1 - (compressed / 100) * 0.72)));

  useEffect(() => {
    if (!active || dragging) return;
    const id = window.setInterval(() => {
      setCompressed((prev) => (prev >= 100 ? 0 : prev + 50));
    }, 1800);
    return () => window.clearInterval(id);
  }, [active, dragging]);

  return (
    <div className="space-y-2.5">
      <div className="flex h-[100px] items-center justify-between gap-3 border border-[var(--border)] bg-[#030303] px-4 font-ascii text-[10px]">
        <div className="space-y-1">
          <div className="text-[9px] text-[#858585]">RAW PATCH MATRIX</div>
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="leading-none tracking-[0.15em]">
              {Array.from({ length: activeCols }).map((__, c) => (
                <span key={c} className={c < 3 ? "text-[var(--accent)]" : "text-[#858585]"}>
                  {(r + c) % 3 === 0 ? "#" : "+"}
                </span>
              ))}
            </div>
          ))}
        </div>

        <span className="text-[var(--accent)]">→</span>

        <div className="border border-[var(--accent)]/40 bg-[#0D0D0D] px-2.5 py-2 text-right">
          <div className="text-[9px] text-[#858585]">BF16 VECTOR</div>
          <div className="mt-1 text-xs font-semibold text-[#F5F5F5]">768-D</div>
          <div className="text-[9px] text-[var(--accent)]">1.18 MB</div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 font-tech text-[10px]">
        <label htmlFor="tinyml-compress" className="text-[#858585] uppercase whitespace-nowrap">
          COMPRESS
        </label>
        <input
          id="tinyml-compress"
          type="range"
          min={0}
          max={100}
          value={compressed}
          onPointerDown={() => {
            setDragging(true);
            onDragChange(true);
          }}
          onPointerUp={() => {
            setDragging(false);
            onDragChange(false);
          }}
          onPointerCancel={() => {
            setDragging(false);
            onDragChange(false);
          }}
          onBlur={() => {
            setDragging(false);
            onDragChange(false);
          }}
          onChange={(e) => setCompressed(Number(e.target.value))}
          className="w-full accent-[var(--accent)] cursor-pointer"
        />
        <span className="text-[var(--accent)]">{compressed}%</span>
      </div>
    </div>
  );
}

function ResourceBudgetExhibit({ wide = false }: { wide?: boolean }) {
  const [mode, setMode] = useState<"flash" | "psram">("psram");

  return (
    <div className={`font-tech ${wide ? "grid grid-cols-1 lg:grid-cols-12 gap-4 items-center" : "space-y-2.5"}`}>
      <div
        className={`border border-[var(--border)] bg-[#030303] p-3.5 flex flex-col justify-between gap-2.5 ${
          wide ? "lg:col-span-8" : "h-[104px]"
        }`}
      >
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[#F5F5F5]">
            {mode === "psram" ? "8 MB OCTAL PSRAM RUNTIME" : "16 MB SPI FLASH PARTITION"}
          </span>
          <span className="text-[var(--accent)]">
            {mode === "psram" ? "DMA + DETECTOR" : "3.11 MB FIRMWARE"}
          </span>
        </div>

        <div className="flex h-6 w-full overflow-hidden border border-[var(--border)] bg-[#0D0D0D]">
          <div
            className="bg-[var(--accent)] text-[#030303] flex items-center justify-center text-[9px] font-semibold transition-all duration-300"
            style={{ width: mode === "psram" ? "34%" : "20%" }}
          >
            {mode === "psram" ? "MODEL + DMA" : "APP BIN"}
          </div>
          <div
            className="bg-[#4ADE80]/30 border-l border-[#030303] text-[var(--accent)] flex items-center justify-center text-[9px] transition-all duration-300"
            style={{ width: mode === "psram" ? "18%" : "10%" }}
          >
            PROJ
          </div>
          <div className="flex-1 flex items-center px-2 text-[9px] text-[#858585]">
            HEADROOM
          </div>
        </div>

        <div className="text-[10px] text-[#858585]">
          {mode === "psram"
            ? "38.4 KB RGB565 frame + ESPDet-Pico activations fit with multi-MB headroom."
            : "3.11 MB compiled camera binary leaves OTA & filesystem flash partitions intact."}
        </div>
      </div>

      <div className={`flex ${wide ? "lg:col-span-4 flex-col gap-2" : "gap-2"} text-[10px]`}>
        {(["psram", "flash"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMode(k);
            }}
            className={`flex-1 border px-3 py-2 min-h-[38px] uppercase transition-colors ${
              mode === k
                ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                : "border-[var(--border)] bg-[#060606] text-[#858585] hover:text-[#F5F5F5]"
            }`}
          >
            {k === "psram" ? "Runtime PSRAM (8 MB)" : "Flash Storage (16 MB)"}
          </button>
        ))}
      </div>
    </div>
  );
}

const BENTO_LAYOUT_MAP: Record<string, { colSpan: number; rowSpan: number; order: number }> = {
  "embedded-vision": { colSpan: 2, rowSpan: 2, order: 0 },
  "edge-ai": { colSpan: 2, rowSpan: 1, order: 1 },
  "tiny-ml": { colSpan: 2, rowSpan: 1, order: 2 },
  "resource-efficiency": { colSpan: 4, rowSpan: 1, order: 3 },
};

export function ResearchExhibits() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [sliderDragging, setSliderDragging] = useState(false);
  const { theme, reducedMotion } = useLab();

  const toggleExpand = (id: string) => {
    soundEngine.playClick();
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    if (!sliderDragging) return;
    const stop = () => setSliderDragging(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [sliderDragging]);

  const orderedPillars = [...RESEARCH_PILLARS].sort(
    (a, b) => (BENTO_LAYOUT_MAP[a.slug]?.order ?? 9) - (BENTO_LAYOUT_MAP[b.slug]?.order ?? 9)
  );

  const glowColor =
    theme === "monochrome" ? "#F5F5F5" : theme === "green" ? "#A3FF12" : "#B6FF35";

  const bentoItems: MagicBentoItem[] = orderedPillars.map((pillar) => {
    const active = activeId === pillar.id;
    const expanded = Boolean(expandedMap[pillar.id]);
    const layout = BENTO_LAYOUT_MAP[pillar.slug] ?? { colSpan: 2, rowSpan: 1, order: 0 };
    const isLarge = pillar.slug === "embedded-vision";
    const isWide = pillar.slug === "resource-efficiency";

    return {
      id: pillar.id,
      colSpan: layout.colSpan,
      rowSpan: layout.rowSpan,
      content: (
        <div
          className="flex h-full flex-col justify-between space-y-5"
          onMouseEnter={() => {
            setActiveId(pillar.id);
            soundEngine.playHover();
          }}
          onMouseLeave={() => setActiveId(null)}
          onFocusCapture={() => setActiveId(pillar.id)}
          onBlurCapture={() => setActiveId(null)}
        >
          <div>
            <div className="flex items-center justify-between font-tech text-[11px] tracking-[0.16em]">
              <span className="text-[#858585]">
                {pillar.id} {"//"} SCIENTIFIC EXHIBIT
              </span>
              <span className={active ? "text-[var(--accent)]" : "text-[#858585]"}>
                {active ? "[ ENGAGED ]" : "[ STANDBY ]"}
              </span>
            </div>

            <h3 className="mt-3 font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#F5F5F5]">
              {pillar.title}
            </h3>

            <p className="mt-2 font-sans-body text-sm text-[#D4D4D4] leading-relaxed">
              {pillar.subtitle}
            </p>
          </div>

          <div className="my-auto">
            {pillar.slug === "edge-ai" && <NeuralExhibit active={active} />}
            {pillar.slug === "embedded-vision" && (
              <ResolutionSliderExhibit onDragChange={setSliderDragging} large={isLarge} />
            )}
            {pillar.slug === "tiny-ml" && (
              <TinyMlMatrixExhibit active={active} onDragChange={setSliderDragging} />
            )}
            {pillar.slug === "resource-efficiency" && <ResourceBudgetExhibit wide={isWide} />}
          </div>

          <div className="space-y-3 border-t border-[#1D1D1D] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-tech text-[10px] tracking-[0.14em] text-[#858585] uppercase">
                {pillar.spec}
              </span>
              <button
                type="button"
                onClick={() => toggleExpand(pillar.id)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1 font-tech text-[10px] tracking-[0.14em] text-[var(--accent)] hover:underline uppercase min-h-[32px]"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    <span>HIDE DETAILS</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    <span>TECHNICAL NOTES</span>
                  </>
                )}
              </button>
            </div>

            {expanded && (
              <p className="font-sans-body text-xs sm:text-sm text-[#D4D4D4] leading-relaxed border-l-2 border-[var(--accent)]/60 pl-3 py-1">
                {pillar.detail}
              </p>
            )}
          </div>
        </div>
      ),
    };
  });

  return (
    <section
      id="research"
      aria-labelledby="research-heading"
      className="relative z-10 border-b border-[var(--border)] px-4 sm:px-8 lg:px-12 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border)] pb-6">
          <div>
            <div className="font-tech text-xs tracking-[0.2em] text-[#858585] uppercase">
              [ LIVING RESEARCH EXHIBITS ]
            </div>
            <h2
              id="research-heading"
              className="mt-2 font-display text-fluid-display font-semibold tracking-[-0.03em] text-[#F5F5F5] uppercase"
            >
              <DecryptedText
                text="RESEARCH"
                animateOn="view"
                sequential={true}
                speed={22}
                maxIterations={6}
                scrambleColor="#B6FF35"
                className="text-[#F5F5F5]"
                encryptedClassName="text-[var(--accent)]"
              />{" "}
              <span className="text-[#858585]">EXHIBITS.</span>
            </h2>
          </div>

          <a
            href="/research"
            data-cursor-label="DOSSIER"
            className="cursor-target green-underline font-tech text-xs tracking-[0.14em] text-[#858585] hover:text-[#F5F5F5] uppercase py-2"
          >
            Read Verified Trial Logs ↗
          </a>
        </div>

        <MagicBento
          items={bentoItems}
          columns={4}
          rowHeight={270}
          gap={18}
          radius={10}
          theme="dark"
          glowColor={glowColor}
          enableBorderGlow={true}
          enableSpotlight={true}
          spotlightRadius={280}
          enableStars={!reducedMotion}
          particleCount={5}
          enableTilt={!sliderDragging && !reducedMotion}
          enableMagnetism={!sliderDragging && !reducedMotion}
          clickEffect={!sliderDragging && !reducedMotion}
          intro={!reducedMotion}
          disableAnimations={reducedMotion}
          style={
            {
              "--mb-surface": "linear-gradient(180deg, #0D0D0D 0%, #070707 100%)",
              "--mb-edge": "rgba(255, 255, 255, 0.08)",
              "--mb-highlight": "rgba(255, 255, 255, 0.04)",
              "--mb-spot-alpha": 0.05,
              "--mb-glow-alpha": 0.65,
              "--mb-pad": "22px",
            } as React.CSSProperties
          }
        />
      </div>
    </section>
  );
}
