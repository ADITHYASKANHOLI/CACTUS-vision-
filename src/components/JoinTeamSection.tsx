"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Mail,
  Send,
  ShieldCheck,
} from "lucide-react";
import { BRAND, CONTRIBUTION_AREAS, type ContributionArea } from "@/config/brand";
import { LabSpecularButton } from "@/components/LabSpecularButton";
import { SproutMascot } from "@/components/SproutMascot";
import SpotlightCard from "@/components/SpotlightCard";
import ScrollReveal from "@/components/ScrollReveal";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

interface FormValues {
  fullName: string;
  email: string;
  organisation: string;
  githubProfile: string;
  areaOfInterest: ContributionArea;
  previousExperience: string;
  introduction: string;
  website: string;
}

const DRAFT_KEY = "cactus_vision_join_draft_v2";

const INITIAL_VALUES: FormValues = {
  fullName: "",
  email: "",
  organisation: "",
  githubProfile: "",
  areaOfInterest: "Embedded Systems",
  previousExperience: "",
  introduction: "",
  website: "",
};

type FieldName = Exclude<keyof FormValues, "website">;
type StepNumber = 1 | 2 | 3;

const PIXEL_ICONS: Record<ContributionArea, string[]> = {
  "Embedded Systems": ["11111", "10101", "11111", "01010", "11011"],
  "ESP32 Development": ["01110", "11011", "10101", "11011", "01110"],
  "Computer Vision": ["00100", "01110", "11011", "01110", "00100"],
  "Machine Learning": ["10001", "11011", "10101", "01010", "00100"],
  "Firmware Engineering": ["11110", "10001", "11100", "10000", "11111"],
  "Hardware Design": ["10101", "11111", "10001", "11111", "10101"],
  "UI/UX Design": ["11111", "10001", "10101", "10001", "11111"],
  "Technical Documentation": ["11110", "10011", "11111", "10101", "11111"],
};

function PixelAreaGlyph({
  area,
  selected,
}: {
  area: ContributionArea;
  selected: boolean;
}) {
  const rows = PIXEL_ICONS[area];
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 5 5"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-300 ${
        selected ? "scale-110" : "group-hover:scale-110"
      }`}
    >
      {rows.map((row, y) =>
        Array.from(row).map((bit, x) =>
          bit === "1" ? (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="0.9"
              height="0.9"
              fill={selected ? "var(--accent)" : "#858585"}
              className={selected && (x + y) % 3 === 0 ? "animate-pulse" : undefined}
            />
          ) : null
        )
      )}
    </svg>
  );
}

const STEP_META = [
  { num: 1 as const, label: "IDENTIFY INTEREST" },
  { num: 2 as const, label: "INTRODUCE YOURSELF" },
  { num: 3 as const, label: "EXPERIENCE & SUBMIT" },
];

const CELEBRATION_PIXELS = Array.from({ length: 14 }, (_, idx) => {
  const angle = (idx / 14) * Math.PI * 2;
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * (46 + (idx % 3) * 18)),
    dy: Math.round(Math.sin(angle) * (34 + (idx % 2) * 16)),
    accent: idx % 2 === 0,
  };
});

export function JoinTeamSection() {
  const formRef = useRef<HTMLFormElement>(null);
  const hydratedDraftRef = useRef(false);
  const headingId = useId();
  const [step, setStep] = useState<StepNumber>(1);
  const stepRail = useRef<HTMLDivElement>(null);
  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    if (window.matchMedia("(max-width: 639px)").matches) {
      const rail = stepRail.current;
      const bounds = rail?.closest("section")?.getBoundingClientRect();
      if (rail && bounds && bounds.top <= 120 && bounds.bottom > 100) {
        rail.scrollIntoView({ block: "start" });
      }
    }
  }, [step]);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string>("");
  const [submittedResult, setSubmittedResult] = useState<{
    referenceId: string;
    message: string;
  } | null>(null);

  const { reducedMotion } = useLab();

  // Restore draft from sessionStorage safely without SSR hydration mismatch
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          step?: StepNumber;
          values?: Partial<FormValues>;
        };
        if (parsed.values) {
          setValues((prev) => ({ ...prev, ...parsed.values, website: "" }));
        }
        if (parsed.step === 1 || parsed.step === 2 || parsed.step === 3) {
          setStep(parsed.step);
        }
      } catch {
        // ignore corrupted draft
      } finally {
        hydratedDraftRef.current = true;
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Persist non-sensitive draft to sessionStorage only after initial hydration restore
  useEffect(() => {
    if (!hydratedDraftRef.current || submittedResult) return;
    try {
      const safeValues = { ...values, website: "" };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, values: safeValues }));
    } catch {
      // ignore storage quota errors
    }
  }, [step, values, submittedResult]);

  const validateField = (name: FieldName, val: string): string | undefined => {
    const trimmed = val.trim();
    switch (name) {
      case "fullName":
        if (trimmed.length < 2) return "Enter your full name (at least 2 characters).";
        return undefined;
      case "email":
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Enter a valid email address.";
        return undefined;
      case "organisation":
        if (trimmed.length < 2) return "Enter your college, university, or organisation.";
        return undefined;
      case "githubProfile":
        if (
          trimmed &&
          !/^(https?:\/\/(www\.)?github\.com\/[A-Za-z0-9-]+|@?[A-Za-z0-9-]{1,39})$/i.test(
            trimmed
          )
        ) {
          return "Enter a valid GitHub profile URL or handle.";
        }
        return undefined;
      case "previousExperience":
        if (trimmed.length < 10)
          return "Describe your previous experience or projects (at least 10 characters).";
        return undefined;
      case "introduction":
        if (trimmed.length < 10) return "Share a brief introduction (at least 10 characters).";
        return undefined;
      default:
        return undefined;
    }
  };

  const handleChange = (name: FieldName, nextVal: string) => {
    setValues((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name]) {
      const msg = validateField(name, nextVal);
      if (!msg) {
        setErrors((prev) => {
          const copy = { ...prev };
          delete copy[name];
          return copy;
        });
      }
    }
  };

  const handleBlur = (name: FieldName) => {
    setFocusedField((prev) => (prev === name ? null : prev));
    if (!values[name] && !touched[name]) return;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateField(name, values[name]);
    setErrors((prev) => {
      const copy = { ...prev };
      if (err) {
        copy[name] = err;
        setLiveStatus(`${name}: ${err}`);
      } else {
        delete copy[name];
      }
      return copy;
    });
  };

  const validateFieldsList = (fields: FieldName[]) => {
    const nextErrors: Partial<Record<FieldName, string>> = {};
    for (const field of fields) {
      const err = validateField(field, values[field]);
      if (err) nextErrors[field] = err;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      const firstInvalid = fields.find((f) => nextErrors[f]);
      if (firstInvalid) {
        const el = formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`);
        el?.focus();
        setLiveStatus(`Validation error: ${nextErrors[firstInvalid]}`);
      }
      return false;
    }
    return true;
  };

  const goNextStep = () => {
    soundEngine.playClick();
    if (step === 1) {
      setStepDir(1);
      setStep(2);
      setLiveStatus("Step 2 of 3: Introduce yourself.");
      return;
    }
    if (step === 2) {
      if (validateFieldsList(["fullName", "email", "organisation", "githubProfile"])) {
        setStepDir(1);
        setStep(3);
        setLiveStatus("Step 3 of 3: Your experience and review.");
      }
    }
  };

  const goPrevStep = () => {
    soundEngine.playClick();
    setStepDir(-1);
    setStep((s) => (s === 3 ? 2 : 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const allOk = validateFieldsList([
      "areaOfInterest",
      "fullName",
      "email",
      "organisation",
      "githubProfile",
      "previousExperience",
      "introduction",
    ]);
    if (!allOk) return;

    setSubmitting(true);
    soundEngine.playClick();

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        setServerError(
          json.error || "Submission failed. Please email cactusvisionofficial@gmail.com."
        );
        setLiveStatus("Application submission encountered an error.");
        return;
      }

      setSubmittedResult({
        referenceId: json.referenceId,
        message: "Application confirmed and logged for maintainer review.",
      });
      setLiveStatus("Welcome to the CACTUS VISION community.");
      setValues(INITIAL_VALUES);
      setErrors({});
      setTouched({});
      setStep(1);
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
    } catch {
      setServerError(
        "Network error while submitting. Please retry or email cactusvisionofficial@gmail.com."
      );
      setLiveStatus("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  };

  const connectorPct = submittedResult ? 100 : step === 1 ? 0 : step === 2 ? 50 : 100;

  const floatingLabelClass = (name: FieldName, required = false) => {
    const active = focusedField === name || values[name].length > 0;
    return `pointer-events-none absolute left-3 z-10 transition-[top,color,font-size] duration-100 font-tech uppercase tracking-[0.12em] ${
      active
        ? "-top-2.5 bg-[#090909] px-1.5 text-[10px] leading-none text-[var(--accent)]"
        : "top-4 text-xs text-[#858585]"
    }${required ? "" : ""}`;
  };

  return (
    <section
      id="join"
      aria-labelledby={headingId}
      className="relative z-10 px-4 sm:px-8 lg:px-12 py-24 sm:py-32"
    >
      {/* Subtle bottom green ambient illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 opacity-[0.07] blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at 65% 85%, var(--accent), transparent 65%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px]">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4 font-tech text-xs tracking-[0.2em] text-[#858585] uppercase">
          <span>[ JOIN CACTUS VISION ]</span>
          <span>STUDENTS · DEVELOPERS · HARDWARE BUILDERS</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Editorial & Direct Contact */}
          <div className="lg:col-span-5 space-y-6">
            <h2
              id={headingId}
              className="font-display text-fluid-display font-semibold tracking-[-0.03em] text-[#F5F5F5] uppercase"
            >
              THE NEXT CONTRIBUTOR
              <br />
              <span className="text-[#858585]">COULD BE YOU.</span>
            </h2>

            <ScrollReveal
              as="p"
              baseOpacity={0.3}
              baseRotation={0}
              enableBlur={false}
              baseOffset={8}
              stagger={0.02}
              mode="enter"
              duration={0.45}
              containerClassName="!my-0"
              textClassName="!font-sans-body !text-sm sm:!text-base !font-normal !leading-relaxed text-[#D4D4D4]"
            >
              Whether you write bare-metal C for ESP32 DMA pipelines, quantize vision networks, design PCBs, or craft crisp technical interfaces—apply in three focused steps.
            </ScrollReveal>

            <div className="border border-[var(--border)] bg-[#090909] p-4 font-tech text-xs space-y-2">
              <div className="flex items-center gap-2 text-[#F5F5F5]">
                <Mail className="h-4 w-4 text-[var(--accent)]" />
                <span>DIRECT CHANNEL</span>
              </div>
              <p className="text-[#858585]">
                Prefer email? Reach the maintainers at{" "}
                <a
                  href={`mailto:${BRAND.email}`}
                  className="text-[#F5F5F5] underline hover:text-[var(--accent)]"
                >
                  {BRAND.email}
                </a>
                .
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[#060606] p-4 font-tech text-[11px] text-[#858585] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
              <p className="leading-relaxed">
                Your draft stays locally in your browser session until you submit. Submitted details
                are transmitted over encrypted HTTPS and used solely by project maintainers for
                contributor onboarding—never sold or shared externally.
              </p>
            </div>
          </div>

          {/* Right 3-Stage Wizard */}
          <div className="lg:col-span-7 border border-[var(--border)] bg-[#090909] p-5 sm:p-8 shadow-[inset_0_1px_0_rgba(245,245,245,0.08)]">
            <div className="visually-hidden" aria-live="polite">
              {liveStatus}
            </div>

            {submittedResult ? (
              <div className="relative overflow-hidden space-y-6 border border-[var(--accent)]/60 bg-[#060904] p-5 sm:p-7 font-tech">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative shrink-0">
                    <SproutMascot
                      imageSrc="/images/sprout-mascot.png"
                      alt="Waving Sprout mascot celebrating your submission"
                      forceWave={true}
                      compact={true}
                    />
                    {!reducedMotion &&
                      CELEBRATION_PIXELS.map((p) => (
                        <span
                          key={p.id}
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 transition-all duration-1000 ${
                            p.accent ? "bg-[var(--accent)]" : "bg-[#F5F5F5]"
                          } animate-ping`}
                          style={{
                            transform: `translate(${p.dx}px, ${p.dy}px)`,
                            animationIterationCount: 2,
                          }}
                        />
                      ))}
                  </div>

                  <div className="space-y-3 text-center sm:text-left">
                    <div className="inline-flex items-center gap-2 text-[var(--accent)] text-sm font-semibold uppercase tracking-[0.06em]">
                      <CheckCircle2 className="h-5 w-5" />
                      <span>WELCOME TO THE CACTUS VISION COMMUNITY.</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F5F5F5] leading-relaxed">
                      {submittedResult.message}
                    </p>
                    <div className="text-[11px] text-[#858585]">
                      REFERENCE ID:{" "}
                      <code className="text-[var(--accent)] break-all">{submittedResult.referenceId}</code>
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setSubmittedResult(null)}
                        className="border border-[var(--border)] bg-[#090909] px-4 py-2.5 min-h-[44px] text-xs tracking-[0.14em] text-[#F5F5F5] hover:border-[var(--accent)] uppercase"
                      >
                        [ Submit Another Application ]
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-7 font-tech">
                {/* Connected 3-Stage Animated Progress Rail */}
                <div className="relative" ref={stepRail} style={{scrollMarginTop: 116}}>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[16%] right-[16%] top-[14px] h-[1px] bg-[#222222]"
                  >
                    <div
                      className="h-full transition-all duration-400 ease-out"
                      style={{
                        width: `${connectorPct}%`,
                        background:
                          "linear-gradient(90deg, var(--accent) 0%, #D4D4D4 100%)",
                      }}
                    />
                  </div>

                  <div className="relative z-10 grid grid-cols-3 gap-2 text-[10px] tracking-[0.1em] uppercase">
                    {STEP_META.map((s) => {
                      const active = step === s.num;
                      const done = step > s.num;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          onClick={() => {
                            if (done || s.num === step) {
                              soundEngine.playClick();
                              setStepDir(s.num < step ? -1 : 1);
                              setStep(s.num);
                            }
                          }}
                          disabled={!done && !active}
                          className={`flex flex-col items-center text-center gap-2 transition-colors ${
                            active
                              ? "text-[#F5F5F5]"
                              : done
                                ? "text-[#D4D4D4] cursor-pointer"
                                : "text-[#737373] cursor-not-allowed"
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border text-[10px] transition-all duration-300 ${
                              active
                                ? "border-[var(--accent)] bg-[#090909] text-[var(--accent)] shadow-[0_0_12px_rgba(182,255,53,0.4)]"
                                : done
                                  ? "border-[var(--accent)] bg-[var(--accent)] text-[#030303] font-bold"
                                  : "border-[#2B2B2B] bg-[#090909] text-[#737373]"
                            }`}
                          >
                            {done ? <Check className="h-3.5 w-3.5" /> : `0${s.num}`}
                          </span>
                          <span className="hidden sm:block">{s.label}</span>
                          <span className="sm:hidden text-[9px]">STEP 0{s.num}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form
                  ref={formRef}
                  onSubmit={handleSubmit}
                  noValidate
                  aria-labelledby={headingId}
                  className="space-y-5"
                >
                  {/* Honeypot field */}
                  <div className="visually-hidden" aria-hidden="true">
                    <label htmlFor="website-field">Website</label>
                    <input
                      id="website-field"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={values.website}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, website: e.target.value }))
                      }
                    />
                  </div>

                  {serverError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 border border-[#FF5B4F] bg-[#160A09] p-3.5 text-xs text-[#FFB4AE]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#FF5B4F]" />
                      <span>{serverError}</span>
                    </div>
                  )}

                  {/* STEP 01 — IDENTIFY YOUR INTEREST */}
                  {step === 1 && (
                    <div
                      key="step-1"
                      className="space-y-5 transition-all duration-250"
                      style={{
                        animation: "mobile-menu-in 0.24s cubic-bezier(0.22,1,0.36,1) forwards",
                      }}
                    >
                      <div className="text-xs text-[#858585]">
                        Select the primary discipline where you want to contribute:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {CONTRIBUTION_AREAS.map((area) => {
                          const selected = values.areaOfInterest === area;
                          return (
                            <SpotlightCard
                              key={area}
                              theme="dark"
                              spotlightColor="#B6FF35"
                              intensity={selected ? 0.16 : 0.08}
                              borderGlow={selected ? 0.8 : 0.35}
                              grain={0.07}
                              style={{
                                borderRadius: "6px",
                                backgroundColor: selected ? "#11160C" : "#070707",
                              }}
                              className={`group cursor-pointer border !p-3.5 transition-all duration-200 ${
                                selected
                                  ? "border-[var(--accent)] scale-[1.01] shadow-[0_0_24px_-14px_rgba(182,255,53,0.45)]"
                                  : "border-[var(--border)] hover:border-[#525252]"
                              }`}
                              role="radio"
                              aria-checked={selected}
                              tabIndex={0}
                              onClick={() => {
                                soundEngine.playClick();
                                setValues((prev) => ({ ...prev, areaOfInterest: area }));
                              }}
                              onKeyDown={(e: React.KeyboardEvent) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  soundEngine.playClick();
                                  setValues((prev) => ({ ...prev, areaOfInterest: area }));
                                }
                              }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <PixelAreaGlyph area={area} selected={selected} />
                                  <span
                                    className={`text-xs font-medium ${
                                      selected ? "text-[var(--accent)]" : "text-[#F5F5F5]"
                                    }`}
                                  >
                                    {area}
                                  </span>
                                </div>
                                <span
                                  className={`flex h-4 w-4 items-center justify-center border transition-colors ${
                                    selected
                                      ? "border-[var(--accent)] bg-[var(--accent)] text-[#030303]"
                                      : "border-[#404040]"
                                  }`}
                                >
                                  {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                                </span>
                              </div>
                            </SpotlightCard>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-end pt-2">
                        <button
                          type="button"
                          onClick={goNextStep}
                          className="cursor-target inline-flex items-center gap-2 border border-[var(--accent)] bg-[var(--accent)]/10 px-5 py-3 min-h-[44px] text-xs tracking-[0.14em] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#030303] transition-colors uppercase font-semibold"
                        >
                          <span>Continue: Introduce Yourself</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 02 — INTRODUCE YOURSELF */}
                  {step === 2 && (
                    <div
                      key="step-2"
                      className="space-y-6"
                      style={{
                        animation:
                          stepDir === 1
                            ? "mobile-menu-in 0.24s cubic-bezier(0.22,1,0.36,1) forwards"
                            : "mobile-menu-in 0.24s cubic-bezier(0.22,1,0.36,1) forwards",
                      }}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="relative">
                          <label
                            htmlFor="apply-fullName"
                            className={floatingLabelClass("fullName", true)}
                          >
                            Full Name <span aria-hidden="true" className="text-[var(--accent)]">*</span>
                          </label>
                          <input
                            id="apply-fullName"
                            name="fullName"
                            type="text"
                            required
                            autoComplete="name"
                            aria-invalid={errors.fullName ? "true" : "false"}
                            aria-describedby={errors.fullName ? "err-fullName" : undefined}
                            value={values.fullName}
                            onFocus={() => setFocusedField("fullName")}
                            onChange={(e) => handleChange("fullName", e.target.value)}
                            onBlur={() => handleBlur("fullName")}
                            className="lab-input min-h-[50px]"
                            placeholder={focusedField === "fullName" ? "Ada Lovelace" : ""}
                          />
                          {errors.fullName && (
                            <p id="err-fullName" className="mt-1.5 text-[11px] text-[#FF6B63]">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div className="relative">
                          <label
                            htmlFor="apply-email"
                            className={floatingLabelClass("email", true)}
                          >
                            Email Address <span aria-hidden="true" className="text-[var(--accent)]">*</span>
                          </label>
                          <input
                            id="apply-email"
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-invalid={errors.email ? "true" : "false"}
                            aria-describedby={errors.email ? "err-email" : undefined}
                            value={values.email}
                            onFocus={() => setFocusedField("email")}
                            onChange={(e) => handleChange("email", e.target.value)}
                            onBlur={() => handleBlur("email")}
                            className="lab-input min-h-[50px]"
                            placeholder={focusedField === "email" ? "you@domain.org" : ""}
                          />
                          {errors.email && (
                            <p id="err-email" className="mt-1.5 text-[11px] text-[#FF6B63]">
                              {errors.email}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="relative">
                          <label
                            htmlFor="apply-org"
                            className={floatingLabelClass("organisation", true)}
                          >
                            College / Organisation{" "}
                            <span aria-hidden="true" className="text-[var(--accent)]">*</span>
                          </label>
                          <input
                            id="apply-org"
                            name="organisation"
                            type="text"
                            required
                            autoComplete="organization"
                            aria-invalid={errors.organisation ? "true" : "false"}
                            aria-describedby={errors.organisation ? "err-org" : undefined}
                            value={values.organisation}
                            onFocus={() => setFocusedField("organisation")}
                            onChange={(e) => handleChange("organisation", e.target.value)}
                            onBlur={() => handleBlur("organisation")}
                            className="lab-input min-h-[50px]"
                            placeholder={focusedField === "organisation" ? "College / Open Lab" : ""}
                          />
                          {errors.organisation && (
                            <p id="err-org" className="mt-1.5 text-[11px] text-[#FF6B63]">
                              {errors.organisation}
                            </p>
                          )}
                        </div>

                        <div className="relative">
                          <label
                            htmlFor="apply-github"
                            className={floatingLabelClass("githubProfile", false)}
                          >
                            GitHub Profile
                          </label>
                          <input
                            id="apply-github"
                            name="githubProfile"
                            type="text"
                            autoComplete="username"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-invalid={errors.githubProfile ? "true" : "false"}
                            aria-describedby={errors.githubProfile ? "err-github" : undefined}
                            value={values.githubProfile}
                            onFocus={() => setFocusedField("githubProfile")}
                            onChange={(e) => handleChange("githubProfile", e.target.value)}
                            onBlur={() => handleBlur("githubProfile")}
                            className="lab-input min-h-[50px]"
                            placeholder={
                              focusedField === "githubProfile" ? "https://github.com/handle" : ""
                            }
                          />
                          {errors.githubProfile && (
                            <p id="err-github" className="mt-1.5 text-[11px] text-[#FF6B63]">
                              {errors.githubProfile}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={goPrevStep}
                          className="inline-flex items-center gap-2 border border-[var(--border)] bg-[#060606] px-4 py-3 min-h-[44px] text-xs text-[#858585] hover:text-[#F5F5F5] uppercase"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          <span>Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={goNextStep}
                          className="cursor-target inline-flex items-center gap-2 border border-[var(--accent)] bg-[var(--accent)]/10 px-5 py-3 min-h-[44px] text-xs tracking-[0.14em] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#030303] transition-colors uppercase font-semibold"
                        >
                          <span>Continue: Experience &amp; Review</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 03 — YOUR EXPERIENCE & SUBMIT */}
                  {step === 3 && (
                    <div
                      key="step-3"
                      className="space-y-6"
                      style={{
                        animation: "mobile-menu-in 0.24s cubic-bezier(0.22,1,0.36,1) forwards",
                      }}
                    >
                      <div className="relative">
                        <label
                          htmlFor="apply-exp"
                          className={floatingLabelClass("previousExperience", true)}
                        >
                          Previous Experience{" "}
                          <span aria-hidden="true" className="text-[var(--accent)]">*</span>
                        </label>
                        <textarea
                          id="apply-exp"
                          name="previousExperience"
                          required
                          rows={3}
                          aria-invalid={errors.previousExperience ? "true" : "false"}
                          aria-describedby={errors.previousExperience ? "err-exp" : undefined}
                          value={values.previousExperience}
                          onFocus={() => setFocusedField("previousExperience")}
                          onChange={(e) => handleChange("previousExperience", e.target.value)}
                          onBlur={() => handleBlur("previousExperience")}
                          className="lab-input resize-y pt-4"
                          placeholder={
                            focusedField === "previousExperience"
                              ? "ESP32/embedded builds, computer vision models, PCB/firmware projects..."
                              : ""
                          }
                        />
                        {errors.previousExperience && (
                          <p id="err-exp" className="mt-1.5 text-[11px] text-[#FF6B63]">
                            {errors.previousExperience}
                          </p>
                        )}
                      </div>

                      <div className="relative">
                        <label
                          htmlFor="apply-intro"
                          className={floatingLabelClass("introduction", true)}
                        >
                          Short Introduction{" "}
                          <span aria-hidden="true" className="text-[var(--accent)]">*</span>
                        </label>
                        <textarea
                          id="apply-intro"
                          name="introduction"
                          required
                          rows={3}
                          aria-invalid={errors.introduction ? "true" : "false"}
                          aria-describedby={errors.introduction ? "err-intro" : undefined}
                          value={values.introduction}
                          onFocus={() => setFocusedField("introduction")}
                          onChange={(e) => handleChange("introduction", e.target.value)}
                          onBlur={() => handleBlur("introduction")}
                          className="lab-input resize-y pt-4"
                          placeholder={
                            focusedField === "introduction"
                              ? "What excites you about edge AI and what would you like to build with CACTUS VISION?"
                              : ""
                          }
                        />
                        {errors.introduction && (
                          <p id="err-intro" className="mt-1.5 text-[11px] text-[#FF6B63]">
                            {errors.introduction}
                          </p>
                        )}
                      </div>

                      {/* Structured Review Summary */}
                      <div className="border border-[var(--border)] bg-[#060606] p-4 space-y-2 text-[11px]">
                        <div className="text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
                          REVIEW APPLICATION SUMMARY
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#858585]">
                          <span>
                            Interest: <strong className="text-[#F5F5F5]">{values.areaOfInterest}</strong>
                          </span>
                          <span>
                            Applicant: <strong className="text-[#F5F5F5]">{values.fullName || "—"}</strong>
                          </span>
                          <span>
                            Email: <strong className="text-[#F5F5F5]">{values.email || "—"}</strong>
                          </span>
                          <span>
                            Organisation: <strong className="text-[#F5F5F5]">{values.organisation || "—"}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={goPrevStep}
                          className="inline-flex items-center gap-2 border border-[var(--border)] bg-[#060606] px-4 py-3 min-h-[44px] text-xs text-[#858585] hover:text-[#F5F5F5] uppercase"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          <span>Back</span>
                        </button>

                        <LabSpecularButton type="submit" disabled={submitting}>
                          <Send className="h-3.5 w-3.5" />
                          <span>{submitting ? "Transmitting..." : "Submit Application"}</span>
                        </LabSpecularButton>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
