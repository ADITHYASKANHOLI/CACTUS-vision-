"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Terminal as TerminalIcon, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { VISION_MODELS } from "@/config/models";
import type { GitHubRepoTelemetry } from "@/lib/github";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

interface LogEntry {
  id: number;
  kind: "cmd" | "out" | "accent" | "error";
  text: string;
}

const VALID_COMMANDS = [
  "help",
  "about",
  "models",
  "sprout",
  "argus",
  "releases",
  "latest",
  "download",
  "documentation",
  "github",
  "contributors",
  "issues",
  "join",
  "contact",
  "theme",
  "theme obsidian",
  "theme monochrome",
  "theme green",
  "logo chrome",
  "logo ascii",
  "logo pixel",
  "replay",
  "focus",
  "sound on",
  "sound off",
  "matrix",
  "clear",
  "exit",
  "hello",
  "whoami",
  "cactus",
  "wake",
  "sleep",
];

export function InteractiveTerminal() {
  const {
    terminalOpen,
    setTerminalOpen,
    formInputFocused,
    theme,
    setTheme,
    toggleTheme,
    setLogoModeOverride,
    triggerLogoReplay,
    triggerMatrix,
    reducedMotion,
    navigateWithTransition,
    dispatchEyeCommand,
    scrollToSection,
  } = useLab();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const entryIdRef = useRef(1);

  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histCursor, setHistCursor] = useState<number>(-1);
  const [copiedLog, setCopiedLog] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 0, kind: "accent", text: "CACTUS_VISION_OS // OBSIDIAN EDITION COMMAND PALETTE" },
    { id: 1, kind: "out", text: 'Type "help" for commands (Tab autocompletes · ↑/↓ history · ⌘K toggles).' },
  ]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (terminalOpen && !dialog.open) {
      dialog.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else if (!terminalOpen && dialog.open) {
      dialog.close();
    }
  }, [terminalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let downOutside = false;
    const isOut = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      downOutside = isOut(e);
    };
    const onUp = (e: PointerEvent) => {
      if (downOutside && isOut(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const appendLines = (lines: Array<{ kind: LogEntry["kind"]; text: string }>) => {
    if (reducedMotion || lines.length <= 1) {
      setLogs((prev) => [
        ...prev,
        ...lines.map((l) => ({ ...l, id: ++entryIdRef.current })),
      ]);
      return;
    }

    lines.forEach((line, idx) => {
      window.setTimeout(() => {
        setLogs((prev) => [...prev, { ...line, id: ++entryIdRef.current }]);
      }, idx * 24);
    });
  };

  const fetchTelemetrySafe = async (): Promise<GitHubRepoTelemetry | null> => {
    try {
      const res = await fetch("/api/github");
      if (!res.ok) return null;
      return (await res.json()) as GitHubRepoTelemetry;
    } catch {
      return null;
    }
  };

  const executeCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase().replace(/\s+/g, " ");
    if (!cmd) return;

    soundEngine.playClick();
    setHistory((prev) => [rawCmd.trim(), ...prev].slice(0, 40));
    setHistCursor(-1);

    setLogs((prev) => [
      ...prev,
      { id: ++entryIdRef.current, kind: "cmd", text: `visitor@cactus-lab:~$ ${rawCmd.trim()}` },
    ]);

    switch (cmd) {
      case "help":
        appendLines([
          { kind: "accent", text: "ALLOWLISTED LAB COMMANDS:" },
          { kind: "out", text: "  about | models | sprout | argus       Explore architectures" },
          { kind: "out", text: "  releases | latest | download          Live firmware releases" },
          { kind: "out", text: "  documentation | join | github         Navigate or inspect links" },
          { kind: "out", text: "  contributors | issues | contact       Community & repository feed" },
          { kind: "out", text: "  wake | sleep | focus                  Control Living ASCII Eye" },
          { kind: "out", text: "  logo [chrome|ascii|pixel] | replay    Liquid Metal Cactus controls" },
          { kind: "out", text: "  theme [obsidian|monochrome|green]     Palette switcher" },
          { kind: "out", text: "  sound [on|off] | matrix | clear | exit" },
          { kind: "accent", text: "  Easter eggs: hello · whoami · cactus" },
        ]);
        break;

      case "about":
        appendLines([
          { kind: "accent", text: "CACTUS VISION // INTELLIGENCE AT THE EDGE." },
          { kind: "out", text: BRAND.summary },
          { kind: "out", text: "Navigating to About section..." },
        ]);
        scrollToSection("about");
        break;

      case "models":
        appendLines([
          { kind: "accent", text: `REGISTERED MODELS (${VISION_MODELS.length}):` },
          ...VISION_MODELS.map((m) => ({
            kind: "out" as const,
            text: `  [${m.code}] ${m.name} — ${m.status}: ${m.shortTagline}`,
          })),
          { kind: "out", text: 'Run "sprout", "argus", or "releases" for specifics.' },
        ]);
        break;

      case "sprout": {
        const sprout = VISION_MODELS.find((m) => m.slug === "sprout");
        appendLines([
          { kind: "accent", text: "MODEL 001 // SPROUT (Experimental Prototype)" },
          { kind: "out", text: "  MCU:      ESP32-S3 N16R8 (16 MB Flash, 8 MB Octal PSRAM)" },
          { kind: "out", text: "  Sensor:   GC2145 (PID 0x2145, 160x120 RGB565)" },
          { kind: "out", text: "  Detector: ESPDet-Pico person detection + 768-D 16x16 patch features" },
          { kind: "out", text: "  Firmware: 3.11 MB camera app (projection.bin = 1.18 MB BF16)" },
          { kind: "out", text: "  Note:     Full LFM2-VL-450M (450.8M params) does NOT run on ESP32-S3." },
          { kind: "out", text: `  Repo:     ${sprout?.actions.tertiaryHref ?? BRAND.githubUrl}` },
        ]);
        break;
      }

      case "argus":
        appendLines([
          { kind: "accent", text: "MODEL 002 // ARGUS (Research Concept)" },
          { kind: "out", text: "  Focus:    Optical + infrared/thermal multimodal vision concepts" },
          { kind: "out", text: "  Identity: Argus Panoptes monochrome mythological plate" },
          { kind: "out", text: "  Status:   Concept stage — no unverified benchmarks or release dates." },
        ]);
        break;

      case "releases": {
        appendLines([{ kind: "out", text: "Querying GitHub releases feed..." }]);
        const gh = await fetchTelemetrySafe();
        if (gh?.releases.length) {
          appendLines([
            { kind: "accent", text: `PUBLISHED RELEASES (${gh.releases.length}):` },
            ...gh.releases.map((r) => ({
              kind: "out" as const,
              text: `  ${r.tagName}${r.isLatest ? " [LATEST]" : ""} — ${r.name} (${r.publishedAt.slice(0, 10)}) | ${
                r.firmwareLinks.length ? `${r.firmwareLinks.length} firmware ZIP` : "Source release"
              }`,
            })),
          ]);
        } else {
          appendLines([{ kind: "error", text: "Unable to load releases feed right now." }]);
        }
        break;
      }

      case "latest": {
        appendLines([{ kind: "out", text: "Checking latest GitHub release..." }]);
        const gh = await fetchTelemetrySafe();
        if (gh?.latestRelease) {
          const r = gh.latestRelease;
          appendLines([
            { kind: "accent", text: `LATEST: ${r.name} (${r.tagName})` },
            { kind: "out", text: `  Published: ${r.publishedAt.slice(0, 10)}` },
            { kind: "out", text: `  URL:       ${r.htmlUrl}` },
            ...(r.firmwareLinks[0]
              ? [{ kind: "accent" as const, text: `  Firmware:  ${r.firmwareLinks[0].url}` }]
              : []),
          ]);
        } else {
          appendLines([{ kind: "error", text: "Latest release metadata unavailable." }]);
        }
        break;
      }

      case "download": {
        const gh = await fetchTelemetrySafe();
        const links = (gh?.releases ?? []).flatMap((r) =>
          r.firmwareLinks.map((fw) => `${r.tagName}: ${fw.fileName} -> ${fw.url}`)
        );
        appendLines([
          { kind: "accent", text: "VERIFIED FIRMWARE DOWNLOAD DESTINATIONS:" },
          ...(links.length
            ? links.map((l) => ({ kind: "out" as const, text: `  ${l}` }))
            : [
                {
                  kind: "out" as const,
                  text: "  Self-test ZIP: https://raw.githubusercontent.com/CACTUSvision/CACTUS-VISION/main/firmware/Cactus-Vision-Sprout-ESP32S3.zip",
                },
              ]),
        ]);
        break;
      }

      case "documentation":
        appendLines([{ kind: "accent", text: "Opening /documentation ..." }]);
        setTerminalOpen(false);
        navigateWithTransition("/documentation");
        break;

      case "github": {
        appendLines([{ kind: "out", text: "Querying /api/github telemetry..." }]);
        const gh = await fetchTelemetrySafe();
        if (gh) {
          appendLines([
            { kind: "accent", text: `REPO: ${gh.fullName} (${gh.source.toUpperCase()})` },
            {
              kind: "out",
              text: `  Stars: ${gh.stars ?? "Unavailable"} | Forks: ${gh.forks ?? "Unavailable"} | Open Issues: ${gh.openIssuesCount ?? "Unavailable"}`,
            },
            {
              kind: "out",
              text: `  Latest Release: ${gh.latestRelease ? `${gh.latestRelease.tagName}` : "Unavailable"}`,
            },
            { kind: "out", text: `  URL: ${gh.htmlUrl}` },
          ]);
        } else {
          appendLines([{ kind: "error", text: "Failed to reach /api/github." }]);
        }
        break;
      }

      case "contributors": {
        const gh = await fetchTelemetrySafe();
        if (gh?.contributors.length) {
          appendLines([
            { kind: "accent", text: `PUBLIC CONTRIBUTORS (${gh.contributors.length}):` },
            ...gh.contributors.map((c) => ({
              kind: "out" as const,
              text: `  @${c.login} — ${c.contributions} commits`,
            })),
          ]);
        } else {
          appendLines([{ kind: "out", text: "Contributor list unavailable while API rate-limited." }]);
        }
        break;
      }

      case "issues": {
        const gh = await fetchTelemetrySafe();
        if (gh?.openIssuesList.length) {
          appendLines([
            { kind: "accent", text: `OPEN REPOSITORY ISSUES (${gh.openIssuesCount ?? gh.openIssuesList.length}):` },
            ...gh.openIssuesList.slice(0, 5).map((iss) => ({
              kind: "out" as const,
              text: `  #${iss.number} ${iss.title}`,
            })),
          ]);
        } else {
          appendLines([{ kind: "out", text: `View issues directly at ${BRAND.githubUrl}/issues` }]);
        }
        break;
      }

      case "join":
        appendLines([{ kind: "accent", text: "Navigating to Join CACTUS VISION..." }]);
        setTerminalOpen(false);
        if (window.location.pathname === "/") {
          scrollToSection("join");
        } else {
          navigateWithTransition("/join-us");
        }
        break;

      case "contact":
        appendLines([
          { kind: "accent", text: "CONTACT & CONTRIBUTION CHANNELS:" },
          { kind: "out", text: `  Email:  ${BRAND.email}` },
          { kind: "out", text: `  GitHub: ${BRAND.githubUrl}` },
        ]);
        break;

      case "theme": {
        const next = toggleTheme();
        appendLines([
          {
            kind: "accent",
            text: `Theme switched -> ${next.toUpperCase()}.`,
          },
        ]);
        break;
      }

      case "theme obsidian":
        setTheme("obsidian");
        appendLines([{ kind: "accent", text: "Palette -> OBSIDIAN EDITION (#030303 · #B6FF35)." }]);
        break;

      case "theme monochrome":
        setTheme("monochrome");
        appendLines([{ kind: "accent", text: "Palette -> MONOCHROME LAB (#030303 · #F5F5F5)." }]);
        break;

      case "theme green":
        setTheme("green");
        appendLines([{ kind: "accent", text: "Palette -> CACTUS PHOSPHOR GREEN (#A3FF12)." }]);
        break;

      case "logo chrome":
        setLogoModeOverride("chrome");
        appendLines([{ kind: "accent", text: "Liquid Metal Cactus mode locked -> CHROME." }]);
        scrollToSection("about");
        break;

      case "logo ascii":
        setLogoModeOverride("ascii");
        appendLines([{ kind: "accent", text: "Liquid Metal Cactus mode locked -> ASCII ORIGIN." }]);
        scrollToSection("about");
        break;

      case "logo pixel":
        setLogoModeOverride("pixel");
        appendLines([{ kind: "accent", text: "Liquid Metal Cactus mode locked -> 25×42 PIXEL." }]);
        scrollToSection("about");
        break;

      case "replay":
        triggerLogoReplay();
        appendLines([{ kind: "accent", text: "Replaying 3-stage cactus materialization sequence..." }]);
        scrollToSection("about");
        break;

      case "focus":
        dispatchEyeCommand("focus");
        appendLines([{ kind: "accent", text: "Signal sent: Living ASCII Eye optical pupil FOCUS." }]);
        break;

      case "sound on":
        soundEngine.setEnabled(true);
        appendLines([{ kind: "accent", text: "Audio synthesizer -> ENABLED." }]);
        break;

      case "sound off":
        soundEngine.setEnabled(false);
        appendLines([{ kind: "out", text: "Audio synthesizer -> MUTED." }]);
        break;

      case "matrix":
        if (reducedMotion) {
          appendLines([{ kind: "out", text: "Prefers-reduced-motion enabled: Matrix effect skipped." }]);
        } else {
          appendLines([{ kind: "accent", text: "Launching ASCII Matrix rain..." }]);
          setTerminalOpen(false);
          triggerMatrix(6500);
        }
        break;

      case "wake":
        dispatchEyeCommand("wake");
        appendLines([{ kind: "accent", text: "Signal sent: Living ASCII Eye AWAKENING." }]);
        break;

      case "sleep":
        dispatchEyeCommand("sleep");
        appendLines([{ kind: "accent", text: "Signal sent: Living ASCII Eye entering SLEEPING rest state." }]);
        break;

      case "hello":
        appendLines([
          { kind: "accent", text: "Greetings, edge builder. The optical sensor acknowledges your presence." },
        ]);
        break;

      case "whoami":
        appendLines([
          { kind: "accent", text: "visitor@cactus-lab — prospective contributor on edge compute session TTY1." },
        ]);
        break;

      case "cactus":
        appendLines([
          { kind: "accent", text: "   _ _" },
          { kind: "accent", text: "  |#|#|" },
          { kind: "accent", text: " _|#|#|_   SPROUT // ESP32-S3" },
          { kind: "accent", text: "|*|#|#|*|  INTELLIGENCE AT THE EDGE." },
          { kind: "accent", text: "  |#|#|" },
        ]);
        break;

      case "clear":
        setLogs([]);
        break;

      case "exit":
        setTerminalOpen(false);
        break;

      default:
        appendLines([
          {
            kind: "error",
            text: `Unrecognized command "${rawCmd.trim()}". Type "help" for allowlisted commands.`,
          },
        ]);
        break;
    }
  };

  const handleCopyOutput = async () => {
    const plain = logs.map((l) => l.text).join("\n");
    try {
      await navigator.clipboard.writeText(plain);
      setCopiedLog(true);
      soundEngine.playClick();
      window.setTimeout(() => setCopiedLog(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, histCursor + 1);
      setHistCursor(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histCursor <= 0) {
        setHistCursor(-1);
        setInput("");
      } else {
        const nextIdx = histCursor - 1;
        setHistCursor(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const q = input.trim().toLowerCase();
      if (!q) return;
      const match = VALID_COMMANDS.find((c) => c.startsWith(q));
      if (match) setInput(match);
    }
  };

  const suggestion =
    input.trim().length > 0
      ? VALID_COMMANDS.find((c) => c.startsWith(input.trim().toLowerCase()))
      : null;

  return (
    <>
      {/* Compact Floating Obsidian Launcher (minimized footprint on mobile, auto-hides while typing in forms) */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          setTerminalOpen(true);
        }}
        aria-label="Open command palette terminal"
        className={`fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[450] inline-flex items-center justify-center sm:justify-start gap-2 rounded-full sm:rounded-sm border border-[#D4D4D4]/25 bg-[#060606]/90 backdrop-blur-md h-10 w-10 sm:w-auto sm:px-3.5 sm:min-h-[44px] font-tech text-xs tracking-[0.14em] text-[#F5F5F5] shadow-[0_12px_32px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(245,245,245,0.1)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all duration-200 ${
          formInputFocused
            ? "opacity-0 pointer-events-none translate-y-3"
            : "opacity-100 translate-y-0"
        }`}
      >
        <TerminalIcon className="h-4 w-4 text-[var(--accent)]" />
        <span className="hidden sm:inline">TERMINAL</span>
        <span className="hidden md:inline text-[10px] text-[#858585]">[⌘K]</span>
      </button>

      {/* Obsidian Glass Command Palette Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="terminal-dialog-title"
        onClose={() => {
          if (dialogRef.current) dialogRef.current.returnValue = "";
          setTerminalOpen(false);
        }}
        className="w-[94vw] sm:w-full max-w-3xl bg-[#070707]/92 backdrop-blur-2xl border border-[#D4D4D4]/30 text-[#F5F5F5] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.98),inset_0_1px_0_rgba(245,245,245,0.16)]"
      >
        <div className="flex items-center justify-between border-b border-[#242424] bg-[#0B0B0B]/80 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 bg-[var(--accent)]" />
            <h1 id="terminal-dialog-title" className="font-tech text-xs tracking-[0.18em] uppercase">
              CACTUS_LAB // TTY1 ({theme.toUpperCase()})
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyOutput}
              aria-label="Copy terminal output"
              className="inline-flex h-9 items-center gap-1.5 border border-[#262626] px-2.5 font-tech text-[10px] text-[#858585] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {copiedLog ? <Check className="h-3 w-3 text-[var(--accent)]" /> : <Copy className="h-3 w-3" />}
              <span className="hidden sm:inline">{copiedLog ? "COPIED" : "COPY"}</span>
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close terminal"
              className="inline-flex h-9 w-9 items-center justify-center border border-[#262626] text-[#858585] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollback Buffer */}
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          className="h-[52dvh] max-h-[410px] overflow-y-auto p-4 font-ascii text-xs sm:text-[13px] leading-6 space-y-1 bg-transparent"
        >
          {logs.map((entry) => (
            <div
              key={entry.id}
              className={
                entry.kind === "cmd"
                  ? "text-[#858585]"
                  : entry.kind === "accent"
                    ? "text-[var(--accent)] font-medium"
                    : entry.kind === "error"
                      ? "text-[#FF6B63]"
                      : "text-[#F5F5F5]"
              }
            >
              <pre className="whitespace-pre-wrap break-words font-ascii">{entry.text}</pre>
            </div>
          ))}
        </div>

        {/* Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = input;
            setInput("");
            void executeCommand(val);
          }}
          className="border-t border-[#242424] bg-[#060606]/90 px-4 py-3"
        >
          <div className="flex items-center gap-2 font-ascii text-xs sm:text-sm">
            <label htmlFor="lab-cli-input" className="text-[var(--accent)] shrink-0">
              $
            </label>
            <div className="relative flex-1 flex items-center">
              <input
                ref={inputRef}
                id="lab-cli-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder='type "help", "logo chrome", "focus", "releases"...'
                className="w-full bg-transparent text-[#F5F5F5] placeholder:text-[#555550] focus:outline-none text-base sm:text-sm"
              />
              {!input && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 h-4 w-2 bg-[var(--accent)] animate-terminal-blink opacity-65"
                />
              )}
            </div>
            {suggestion && suggestion !== input.trim().toLowerCase() && (
              <button
                type="button"
                onClick={() => {
                  setInput(suggestion);
                  inputRef.current?.focus();
                }}
                className="border border-[#2A2A2A] px-2 py-1 text-[10px] text-[#858585] hover:text-[var(--accent)] whitespace-nowrap"
              >
                TAB → {suggestion}
              </button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
