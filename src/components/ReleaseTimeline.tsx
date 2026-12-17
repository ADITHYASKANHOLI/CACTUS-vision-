"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  ExternalLink,
  RefreshCw,
  Tag,
} from "lucide-react";
import type { GitHubRelease, GitHubRepoTelemetry } from "@/lib/github";
import { soundEngine } from "@/lib/audio";

function formatReleaseDate(iso: string) {
  if (!iso) return "Date unavailable";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

interface ReleaseTimelineProps {
  data: GitHubRepoTelemetry | null;
  loading: boolean;
  onRefresh: () => void;
  compact?: boolean;
}

export function ReleaseTimeline({
  data,
  loading,
  onRefresh,
  compact = false,
}: ReleaseTimelineProps) {
  const releases = data?.releases ?? [];
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState<boolean>(!compact);
  const [installExpanded, setInstallExpanded] = useState<boolean>(false);

  const activeRelease: GitHubRelease | null =
    releases.find((r) => r.tagName === selectedTag) ?? releases[0] ?? null;

  const activeIdx = Math.max(
    0,
    releases.findIndex((r) => r.tagName === activeRelease?.tagName)
  );
  const connectorPct =
    releases.length <= 1 ? 100 : Math.round(((activeIdx + 1) / releases.length) * 100);

  return (
    <div className="space-y-6 font-tech">
      {/* Header status + Manual Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] tracking-[0.16em] uppercase">
          <Tag className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="text-[#F5F5F5]">PUBLISHED GITHUB RELEASES</span>
          {data?.source === "stale" && (
            <span className="inline-flex items-center gap-1 border border-[#FACC15]/40 bg-[#1A1606] px-2 py-0.5 text-[10px] text-[#FACC15]">
              <AlertTriangle className="h-3 w-3" />
              STALE SNAPSHOT
            </span>
          )}
          {data?.source === "unavailable" && releases.length === 0 && (
            <span className="border border-[#FF5B4F]/50 px-2 py-0.5 text-[10px] text-[#FF6B63]">
              FEED UNAVAILABLE
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onRefresh();
          }}
          aria-label="Refresh GitHub releases"
          className="cursor-target inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#090909] px-3 py-1.5 min-h-[36px] text-[10px] tracking-[0.14em] text-[#F5F5F5] hover:border-[var(--accent)] hover:text-[var(--accent)] uppercase transition-colors"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "REFRESHING" : "REFRESH RELEASES"}</span>
        </button>
      </div>

      {/* Loading Skeleton (never temporary zero) */}
      {loading && releases.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" aria-busy="true">
          <div className="lg:col-span-4 space-y-3 pl-5 border-l border-[#1C1C1C]">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse border border-[var(--border)] bg-[#090909]"
              />
            ))}
          </div>
          <div className="lg:col-span-8 h-60 animate-pulse border border-[#323232] bg-[#090909]" />
        </div>
      ) : releases.length === 0 ? (
        <div className="border border-[var(--border)] bg-[#090909] p-5 text-xs text-[#858585] space-y-2">
          <p>
            Unable to retrieve release metadata right now
            {data?.errorMessage ? ` (${data.errorMessage})` : ""}.
          </p>
          <a
            href="https://github.com/CACTUSvision/CACTUS-VISION/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
          >
            <span>Inspect Releases on GitHub</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Vertical Timeline with Illuminated Version Markers & Animated Spine */}
          <div
            role="tablist"
            aria-label="Published release versions"
            className="lg:col-span-4 relative pl-6 space-y-3"
          >
            {/* Base Spine + Animated Connecting Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-[1px] bg-[#202020]"
            >
              <div
                className="w-full origin-top transition-all duration-500 ease-out"
                style={{
                  height: `${connectorPct}%`,
                  background:
                    "linear-gradient(180deg, var(--accent) 0%, #D4D4D4 75%, rgba(212,212,212,0.15) 100%)",
                }}
              />
            </div>

            {releases.map((rel) => {
              const selected = activeRelease?.tagName === rel.tagName;
              return (
                <div key={rel.tagName} className="relative">
                  {/* Illuminated Version Node Marker */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[22px] top-5 h-3 w-3 rounded-full border transition-all duration-300 ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent)] shadow-[0_0_12px_var(--accent)] scale-110"
                        : rel.isLatest
                          ? "border-[#D4D4D4] bg-[#D4D4D4]/30"
                          : "border-[#383838] bg-[#030303]"
                    }`}
                  />

                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedTag(rel.tagName);
                    }}
                    className={`cursor-target w-full text-left border p-3.5 transition-all duration-250 ${
                      selected
                        ? "border-[#D4D4D4]/75 bg-[#0E0E0E] shadow-[0_0_24px_-14px_rgba(245,245,245,0.45)]"
                        : "border-[var(--border)] bg-[#060606] hover:border-[#525252]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          selected ? "text-[#F5F5F5]" : "text-[#D4D4D4]"
                        }`}
                      >
                        {rel.tagName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {rel.isLatest && (
                          <span className="border border-[var(--accent)]/60 bg-[var(--accent)]/10 px-1.5 py-0.5 text-[9px] tracking-[0.14em] text-[var(--accent)] uppercase">
                            LATEST
                          </span>
                        )}
                        {rel.sourceReleaseOnly ? (
                          <span className="border border-[var(--border)] px-1.5 py-0.5 text-[9px] text-[#858585] uppercase">
                            SOURCE ONLY
                          </span>
                        ) : (
                          <span className="border border-[#4ADE80]/40 px-1.5 py-0.5 text-[9px] text-[#4ADE80] uppercase">
                            FIRMWARE
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1 text-[11px] text-[#858585] line-clamp-1">{rel.name}</div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#737373]">
                      <span>{formatReleaseDate(rel.publishedAt)}</span>
                      {selected && <span className="text-[var(--accent)]">ACTIVE</span>}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right: Prominent Feature Panel with Subtle Silver Reflective Border */}
          {activeRelease && (
            <div
              role="tabpanel"
              className="lg:col-span-8 relative overflow-hidden border border-[#D4D4D4]/35 bg-gradient-to-b from-[#0E0E0E] via-[#090909] to-[#050505] p-5 sm:p-7 space-y-5 shadow-[inset_0_1px_0_0_rgba(245,245,245,0.14),0_20px_50px_-28px_rgba(245,245,245,0.22)]"
            >
              {/* Top Silver Highlight Edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5F5F5]/65 to-transparent"
              />

              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E1E1E] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] uppercase">
                    <span className="text-[var(--accent)]">{activeRelease.tagName}</span>
                    <span className="text-[#737373]">·</span>
                    <span className="text-[#858585]">
                      PUBLISHED {formatReleaseDate(activeRelease.publishedAt)}
                    </span>
                    {activeRelease.isLatest && (
                      <span className="border border-[var(--accent)]/60 bg-[var(--accent)]/10 px-2 py-0.5 text-[var(--accent)]">
                        LATEST RELEASE
                      </span>
                    )}
                    <span className="border border-[#D4D4D4]/30 px-2 py-0.5 text-[#D4D4D4]">
                      ACTIVE PANEL
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
                    {activeRelease.name}
                  </h3>
                </div>

                <a
                  href={activeRelease.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor-label="GITHUB"
                  className="cursor-target inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#060606] px-3 py-2 text-[11px] text-[#D4D4D4] hover:border-[#F5F5F5] hover:text-[#F5F5F5] uppercase"
                >
                  <span>Release Page</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* Expandable Release Notes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[0.16em] text-[#858585] uppercase">
                    RELEASE NOTES
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setNotesExpanded((v) => !v);
                    }}
                    aria-expanded={notesExpanded}
                    className="inline-flex items-center gap-1 text-[10px] tracking-[0.14em] text-[#D4D4D4] hover:text-[var(--accent)] uppercase min-h-[30px]"
                  >
                    {notesExpanded ? (
                      <>
                        <ChevronUp className="h-3 w-3" />
                        <span>COMPACT</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3" />
                        <span>EXPAND NOTES</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-xs leading-relaxed text-[#D4D4D4] whitespace-pre-line">
                  {!notesExpanded && activeRelease.notesText.length > 260
                    ? `${activeRelease.notesText.slice(0, 260)}...`
                    : activeRelease.notesText || "See GitHub release page for changelog details."}
                </div>
              </div>

              {/* Firmware Availability & Actions — NEVER label source archives as flashable firmware */}
              <div className="border border-[var(--border)] bg-[#060606] p-4 space-y-3">
                <div className="text-[10px] tracking-[0.16em] text-[#858585] uppercase">
                  FIRMWARE AVAILABILITY
                </div>

                {activeRelease.firmwareLinks.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {activeRelease.firmwareLinks.map((fw) => (
                      <a
                        key={fw.url}
                        href={fw.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor-label="FIRMWARE"
                        className="cursor-target inline-flex items-center gap-2 border border-[var(--accent)]/60 bg-[var(--accent)]/10 px-4 py-2.5 min-h-[44px] text-xs text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#030303] transition-colors uppercase"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{fw.fileName}</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#858585]">
                    Source release only — no standalone flashable firmware image attached to this tag. Build from source or use a firmware-bearing release (v1.2 or v1.0).
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-4 border-t border-[#1A1A1A] text-[11px]">
                  <a
                    href={activeRelease.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-target green-underline inline-flex items-center gap-1.5 text-[#F5F5F5] hover:text-[var(--accent)] py-1"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Source Code ({activeRelease.tagName})</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  {activeRelease.docsUrl && (
                    <a
                      href={activeRelease.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-target green-underline inline-flex items-center gap-1.5 text-[#858585] hover:text-[#F5F5F5] py-1"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Release Docs</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInstallExpanded((v) => !v);
                    }}
                    aria-expanded={installExpanded}
                    className="cursor-target inline-flex items-center gap-1 text-[var(--accent)] hover:underline py-1"
                  >
                    <span>Installation Instructions</span>
                    {installExpanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>

                  <Link
                    href="/documentation#sprout"
                    className="cursor-target green-underline inline-flex items-center gap-1.5 text-[#858585] hover:text-[#F5F5F5] py-1"
                  >
                    <span>Flashing Guide</span>
                  </Link>
                </div>

                {installExpanded && (
                  <div className="mt-2 border-t border-[#1A1A1A] pt-3 space-y-2 text-[11px]">
                    <pre className="overflow-x-auto bg-[#030303] border border-[#1E1E1E] p-3 text-[#4ADE80]">
{activeRelease.sourceReleaseOnly
  ? `git clone https://github.com/CACTUSvision/CACTUS-VISION.git\ngit checkout ${activeRelease.tagName}\nidf.py set-target esp32s3 && idf.py build flash`
  : `python -m esptool --chip esp32s3 --port "$PORT" --baud 115200 write-flash 0x0 ${
      activeRelease.firmwareLinks[0]?.fileName ?? "firmware.bin"
    }`}
                    </pre>
                    <p className="text-[#858585]">
                      Flash <code>0x0</code> on fresh boards or <code>0x10000</code> (3 MiB app partition) to preserve partition table.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
