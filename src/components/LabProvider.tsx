"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import Lenis from "lenis";

export type LabTheme = "obsidian" | "green" | "monochrome";
export type LogoMaterialMode = "ascii" | "pixel" | "chrome";
export type LabSectionId =
  | "home"
  | "sprout"
  | "argus"
  | "research"
  | "about"
  | "open-source"
  | "join";
export type EyeCommand = "wake" | "sleep" | "blink" | "focus";

interface NavTarget {
  x: number;
  y: number;
}

interface LabContextValue {
  theme: LabTheme;
  setTheme: (theme: LabTheme) => void;
  toggleTheme: () => LabTheme;
  logoModeOverride: LogoMaterialMode | null;
  setLogoModeOverride: (mode: LogoMaterialMode | null) => void;
  logoReplayCounter: number;
  triggerLogoReplay: () => void;
  reducedMotion: boolean;
  activeSection: LabSectionId;
  setActiveSection: (section: LabSectionId) => void;
  scrolled: boolean;
  bootDone: boolean;
  bootPhase: "typing" | "converging" | "ready";
  skipBoot: () => void;
  replayBoot: () => void;
  terminalOpen: boolean;
  setTerminalOpen: (open: boolean) => void;
  formInputFocused: boolean;
  matrixActive: boolean;
  triggerMatrix: (durationMs?: number) => void;
  stopMatrix: () => void;
  navGazeTargetRef: React.MutableRefObject<NavTarget | null>;
  setNavGazeFromElement: (el: HTMLElement | null) => void;
  dispatchEyeCommand: (cmd: EyeCommand) => void;
  subscribeEyeCommands: (fn: (cmd: EyeCommand) => void) => () => void;
  scrollToSection: (id: string, opts?: { immediate?: boolean; updateHash?: boolean }) => void;
  navigateWithTransition: (href: string, direction?: "forward" | "back") => void;
}

const LabContext = createContext<LabContextValue | null>(null);

export function useLab() {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error("useLab must be used inside LabProvider");
  }
  return ctx;
}

const TRACKED_SECTIONS: LabSectionId[] = [
  "home",
  "sprout",
  "argus",
  "research",
  "about",
  "open-source",
  "join",
];

function sectionOffset() {
  return window.matchMedia("(max-width: 639px)").matches
    ? document.getElementById("site-header")?.offsetHeight ?? 100
    : 72;
}

function normalizeHashSection(hashId: string): LabSectionId {
  const clean = hashId.replace(/^#/, "");
  if (clean === "models" || clean === "sprout") return "sprout";
  if (clean === "argus") return "argus";
  if (clean === "research") return "research";
  if (clean === "about") return "about";
  if (clean === "open-source") return "open-source";
  if (clean === "join") return "join";
  return "home";
}

export function LabProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [theme, setThemeState] = useState<LabTheme>("obsidian");
  const [logoModeOverride, setLogoModeOverride] = useState<LogoMaterialMode | null>(null);
  const [logoReplayCounter, setLogoReplayCounter] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeSection, setActiveSection] = useState<LabSectionId>("home");
  const [scrolled, setScrolled] = useState(false);
  const [bootPhase, setBootPhase] = useState<"typing" | "converging" | "ready">("ready");
  const [bootDone, setBootDone] = useState(true);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [formInputFocused, setFormInputFocused] = useState(false);
  const [matrixActive, setMatrixActive] = useState(false);
  const [transitionState, setTransitionState] = useState<"idle" | "forward" | "back">("idle");

  const navGazeTargetRef = useRef<NavTarget | null>(null);
  const matrixTimerRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const eyeListenersRef = useRef<Set<(cmd: EyeCommand) => void>>(new Set());

  // Reduced motion detection
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Boot intro once per session ONLY when entering homepage at top without a deep hash
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seen = sessionStorage.getItem("cactus_vision_boot_seen");
    const hasHash = typeof window !== "undefined" && window.location.hash.length > 1;
    const id = requestAnimationFrame(() => {
      if (mq.matches || seen || pathname !== "/" || hasHash) {
        setBootPhase("ready");
        setBootDone(true);
      } else {
        setBootDone(false);
        setBootPhase("typing");
      }
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  // Initialize Lenis smooth scroll cleanly without fighting URL hash anchors
  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current = null;
      return;
    }
    const lenis = new Lenis({
      duration: 0.95,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToSection = useCallback(
    (id: string, opts?: { immediate?: boolean; updateHash?: boolean }) => {
      const cleanId = id.replace(/^#/, "");
      const el = document.getElementById(cleanId);
      if (!el) return;

      const offset = -sectionOffset();
      if (opts?.updateHash !== false && typeof window !== "undefined") {
        const nextHash = `#${cleanId}`;
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, "", nextHash);
        }
      }

      setActiveSection(normalizeHashSection(cleanId));

      const topY = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
      if (opts?.immediate || reducedMotion) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(topY, { immediate: true, force: true });
        } else {
          window.scrollTo({ top: topY, behavior: "auto" });
        }
      } else if (lenisRef.current) {
        lenisRef.current.scrollTo(el, { offset, duration: 0.88, force: true });
      } else {
        el.scrollIntoView({ behavior: "smooth" });
      }
    },
    [reducedMotion]
  );

  // Restore exact section when opening /#about, /#models, /#join, /#research, or using browser Back/Forward
  useEffect(() => {
    if (pathname !== "/") return;

    const alignToHash = (immediate = true) => {
      const rawHash = window.location.hash;
      if (!rawHash || rawHash.length <= 1) return;
      const targetId = rawHash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        const y = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - sectionOffset());
        if (lenisRef.current) {
          lenisRef.current.scrollTo(y, { immediate, force: true });
        } else {
          window.scrollTo({ top: y, behavior: "auto" });
        }
        setActiveSection(normalizeHashSection(targetId));
      }
    };

    // Wait briefly after fonts / ScrollTrigger pin spacing initialize before final exact alignment
    const t1 = window.setTimeout(() => alignToHash(true), 80);
    const t2 = window.setTimeout(() => alignToHash(true), 320);

    const onHashOrPop = () => {
      if (window.location.hash.length > 1) {
        alignToHash(true);
      } else {
        setActiveSection("home");
      }
    };

    window.addEventListener("hashchange", onHashOrPop);
    window.addEventListener("popstate", onHashOrPop);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("hashchange", onHashOrPop);
      window.removeEventListener("popstate", onHashOrPop);
    };
  }, [pathname]);

  // Zero-re-render CSS custom property progress update + compact header threshold + route fallback
  useEffect(() => {
    const routeFallback = (): LabSectionId => {
      if (pathname.startsWith("/models/argus")) return "argus";
      if (pathname.startsWith("/models")) return "sprout";
      if (pathname.startsWith("/research") || pathname.startsWith("/documentation")) return "research";
      if (pathname.startsWith("/open-source")) return "open-source";
      if (pathname.startsWith("/join-us")) return "join";
      return "home";
    };

    const rafId = requestAnimationFrame(() => {
      if (pathname !== "/") {
        setActiveSection(routeFallback());
      }
    });

    const onScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, y / maxScroll));
      document.documentElement.style.setProperty("--lab-scroll-progress", pct.toFixed(4));
      setScrolled((prev) => {
        const next = y > 48;
        return prev === next ? prev : next;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  // IntersectionObserver for active section on homepage
  useEffect(() => {
    if (pathname !== "/") return;

    const ratios = new Map<LabSectionId, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id as LabSectionId;
          if (TRACKED_SECTIONS.includes(id)) {
            ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
          }
        }
        let best: LabSectionId | null = null;
        let bestScore = 0;
        for (const id of TRACKED_SECTIONS) {
          const score = ratios.get(id) ?? 0;
          if (score > bestScore) {
            bestScore = score;
            best = id;
          }
        }
        if (best) setActiveSection(best);
      },
      {
        rootMargin: "-20% 0px -36% 0px",
        threshold: [0.05, 0.25, 0.55],
      }
    );

    const attach = () => {
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    };
    attach();
    const timer = window.setTimeout(attach, 400);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname]);

  // Detect active form focus so floating controls never cover inputs/buttons
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      Boolean(el.closest("#join, form")) &&
      (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");

    const onFocusIn = (e: FocusEvent) => {
      if (isField(e.target)) setFormInputFocused(true);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isField(document.activeElement)) {
          setFormInputFocused(false);
        }
      }, 60);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  // Apply lab theme attribute on documentElement
  useEffect(() => {
    document.documentElement.setAttribute("data-lab-theme", theme);
  }, [theme]);

  const setTheme = useCallback((next: LabTheme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    let resolved: LabTheme = "obsidian";
    setThemeState((prev) => {
      resolved =
        prev === "obsidian"
          ? "green"
          : prev === "green"
            ? "monochrome"
            : "obsidian";
      return resolved;
    });
    return resolved;
  }, []);

  const triggerLogoReplay = useCallback(() => {
    setLogoReplayCounter((c) => c + 1);
  }, []);

  const skipBoot = useCallback(() => {
    sessionStorage.setItem("cactus_vision_boot_seen", "1");
    setBootPhase("ready");
    setBootDone(true);
  }, []);

  const replayBoot = useCallback(() => {
    if (reducedMotion) return;
    sessionStorage.removeItem("cactus_vision_boot_seen");
    if (pathname !== "/") {
      router.push("/");
    }
    setBootDone(false);
    setBootPhase("typing");
  }, [pathname, reducedMotion, router]);

  useEffect(() => {
    if (bootPhase === "ready") return;
    if (bootPhase === "typing") {
      const t = window.setTimeout(() => setBootPhase("converging"), 1500);
      return () => window.clearTimeout(t);
    }
    if (bootPhase === "converging") {
      const t = window.setTimeout(() => {
        sessionStorage.setItem("cactus_vision_boot_seen", "1");
        setBootPhase("ready");
        setBootDone(true);
      }, 920);
      return () => window.clearTimeout(t);
    }
  }, [bootPhase]);

  const stopMatrix = useCallback(() => {
    if (matrixTimerRef.current) {
      window.clearTimeout(matrixTimerRef.current);
      matrixTimerRef.current = null;
    }
    setMatrixActive(false);
  }, []);

  const triggerMatrix = useCallback(
    (durationMs = 6500) => {
      if (reducedMotion) return;
      if (matrixTimerRef.current) window.clearTimeout(matrixTimerRef.current);
      setMatrixActive(true);
      matrixTimerRef.current = window.setTimeout(() => {
        setMatrixActive(false);
        matrixTimerRef.current = null;
      }, durationMs);
    },
    [reducedMotion]
  );

  // Global terminal shortcut: Ctrl+` or Cmd/Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "`" || e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const setNavGazeFromElement = useCallback((el: HTMLElement | null) => {
    if (!el || typeof window === "undefined") {
      navGazeTargetRef.current = null;
      return;
    }
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    navGazeTargetRef.current = {
      x: (cx / window.innerWidth) * 2 - 1,
      y: (cy / window.innerHeight) * 2 - 1,
    };
  }, []);

  const dispatchEyeCommand = useCallback((cmd: EyeCommand) => {
    eyeListenersRef.current.forEach((fn) => fn(cmd));
  }, []);

  const subscribeEyeCommands = useCallback((fn: (cmd: EyeCommand) => void) => {
    eyeListenersRef.current.add(fn);
    return () => {
      eyeListenersRef.current.delete(fn);
    };
  }, []);

  const navigateWithTransition = useCallback(
    (href: string, direction: "forward" | "back" = "forward") => {
      if (href === pathname) {
        if (lenisRef.current && !reducedMotion) {
          lenisRef.current.scrollTo(0, { duration: 0.8 });
        } else {
          window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
        }
        return;
      }
      if (href.startsWith("http")) {
        window.open(href, "_blank", "noopener,noreferrer");
        return;
      }
      if (href.startsWith("/#") && pathname === "/") {
        scrollToSection(href.slice(2));
        return;
      }
      if (reducedMotion) {
        router.push(href);
        return;
      }
      setTransitionState(direction);
      window.setTimeout(() => {
        router.push(href);
        window.setTimeout(() => setTransitionState("idle"), 240);
      }, 170);
    },
    [pathname, reducedMotion, router, scrollToSection]
  );

  return (
    <LabContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        logoModeOverride,
        setLogoModeOverride,
        logoReplayCounter,
        triggerLogoReplay,
        reducedMotion,
        activeSection,
        setActiveSection,
        scrolled,
        bootDone,
        bootPhase,
        skipBoot,
        replayBoot,
        terminalOpen,
        setTerminalOpen,
        formInputFocused,
        matrixActive,
        triggerMatrix,
        stopMatrix,
        navGazeTargetRef,
        setNavGazeFromElement,
        dispatchEyeCommand,
        subscribeEyeCommands,
        scrollToSection,
        navigateWithTransition,
      }}
    >
      {children}
      {transitionState !== "idle" && <PixelTransitionCurtain direction={transitionState} />}
    </LabContext.Provider>
  );
}

function PixelTransitionCurtain({ direction }: { direction: "forward" | "back" }) {
  const blocks = 48;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[950] pointer-events-none grid grid-cols-8 grid-rows-6"
    >
      {Array.from({ length: blocks }).map((_, idx) => {
        const order = direction === "forward" ? idx : blocks - 1 - idx;
        const delay = ((order * 13) % 12) * 12;
        return (
          <div
            key={idx}
            className="bg-[#030303] border border-[#141414]/60 transition-opacity duration-150"
            style={{
              animation: `pixel-flash 240ms steps(2, end) ${delay}ms both`,
              backgroundColor: order % 11 === 0 ? "rgba(182, 255, 53, 0.14)" : "#030303",
            }}
          />
        );
      })}
      <style>{`
        @keyframes pixel-flash {
          0% { opacity: 0; }
          45% { opacity: 1; }
          100% { opacity: 0.92; }
        }
      `}</style>
    </div>
  );
}
