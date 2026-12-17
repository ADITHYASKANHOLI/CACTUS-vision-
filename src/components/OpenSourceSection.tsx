"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, GitCommit, GitFork, RefreshCw, Star, Users } from "lucide-react";
import { BRAND } from "@/config/brand";
import type { GitHubRepoTelemetry } from "@/lib/github";
import DecryptedText from "@/components/DecryptedText";
import CountUp from "@/components/CountUp";
import { LabSpecularButton } from "@/components/LabSpecularButton";
import { ReleaseTimeline } from "@/components/ReleaseTimeline";
import { useLab } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

const CLONE_CMD = `git clone ${BRAND.githubUrl}.git`;

function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

export function OpenSourceSection({ initialData }: { initialData?: GitHubRepoTelemetry }) {
  const [data, setData] = useState<GitHubRepoTelemetry | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [copied, setCopied] = useState(false);
  const { scrollToSection } = useLab();

  const loadTelemetry = async (force = false) => {
    setLoading(true);
    try {
      const res = await fetch(force ? "/api/github?refresh=1" : "/api/github", {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as GitHubRepoTelemetry;
        setData(json);
      }
    } catch {
      // Preserve existing cached/unavailable snapshot
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialData) return;
    let active = true;
    fetch("/api/github", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<GitHubRepoTelemetry>) : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialData]);

  const handleCopyClone = async () => {
    try {
      await navigator.clipboard.writeText(CLONE_CMD);
      setCopied(true);
      soundEngine.playClick();
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = CLONE_CMD;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  // Never show 0 during loading or when unavailable — render skeleton while syncing, UNAVAILABLE if absent.
  const renderMetric = (n: number | null | undefined, requireKnownContributors = false) => {
    if (loading && (n === null || n === undefined)) {
      return (
        <span
          aria-hidden="true"
          className="inline-block h-7 w-16 animate-pulse border border-[#222222] bg-[#141414]"
        />
      );
    }
    if (n === null || n === undefined) {
      return <span className="font-tech text-xs sm:text-sm text-[#858585]">UNAVAILABLE</span>;
    }
    if (
      requireKnownContributors &&
      n === 0 &&
      (data?.source === "unavailable" || data?.source === "stale")
    ) {
      return <span className="font-tech text-xs sm:text-sm text-[#858585]">UNAVAILABLE</span>;
    }
    return <CountUp to={n} duration={1.0} />;
  };

  const statusBadge =
    data?.source === "live"
      ? { label: "● GITHUB API LIVE", color: "text-[var(--accent)]" }
      : data?.source === "cached"
        ? { label: "● CACHED SNAPSHOT", color: "text-[var(--accent)]" }
        : data?.source === "stale"
          ? { label: "● STALE CACHE / PARTIAL FEED", color: "text-[#FACC15]" }
          : loading
            ? { label: "● SYNCING...", color: "text-[#D4D4D4]" }
            : { label: "● API UNAVAILABLE", color: "text-[#858585]" };

  return (
    <section
      id="open-source"
      aria-labelledby="open-source-heading"
      className="relative z-10 border-b border-[var(--border)] px-4 sm:px-8 lg:px-12 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4 font-tech text-xs tracking-[0.2em] text-[#858585] uppercase">
          <span>[ REPOSITORY &amp; RELEASE CENTRE ]</span>
          <div className="flex items-center gap-3">
            <span className={statusBadge.color}>{statusBadge.label}</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                void loadTelemetry(true);
              }}
              aria-label="Refresh GitHub telemetry and releases"
              className="cursor-target inline-flex items-center gap-1 border border-[var(--border)] bg-[#090909] px-2.5 py-1 min-h-[32px] text-[10px] text-[#F5F5F5] hover:border-[#F5F5F5]"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              <span>SYNC</span>
            </button>
          </div>
        </div>

        {/* Heading + Primary Join CTA + Secondary Understated Links */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7 space-y-3">
            <div className="font-tech text-xs tracking-[0.22em] text-[#858585] uppercase">
              <DecryptedText
                text="OPEN SOURCE"
                animateOn="view"
                sequential={true}
                speed={22}
                maxIterations={6}
                scrambleColor="#B6FF35"
                className="text-[#F5F5F5]"
                encryptedClassName="text-[var(--accent)]"
              />
            </div>
            <h2
              id="open-source-heading"
              className="font-display text-fluid-display font-semibold tracking-[-0.03em] text-[#F5F5F5] uppercase"
            >
              BUILT IN THE OPEN.
              <br />
              <span className="text-[#858585]">GROWN TOGETHER.</span>
            </h2>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <p className="font-sans-body text-sm leading-relaxed text-[#D4D4D4]">
              {data?.description ||
                "Open-source ESP32-S3 vision patch encoder with tested firmware, camera capture examples, and transparent hardware trials."}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <LabSpecularButton onClick={() => scrollToSection("join")}>
                Join CACTUS VISION
              </LabSpecularButton>

              <a
                href={BRAND.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor-label="STAR"
                className="cursor-target green-underline inline-flex items-center gap-1.5 border border-[var(--border)] bg-[#090909] px-3.5 py-2.5 min-h-[44px] font-tech text-xs tracking-[0.12em] text-[#F5F5F5] hover:border-[#F5F5F5] uppercase"
              >
                <Star className="h-3.5 w-3.5" />
                <span>Star</span>
              </a>

              <a
                href={`${BRAND.githubUrl}/issues`}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor-label="ISSUES"
                className="cursor-target green-underline inline-flex items-center gap-1 px-2 py-2.5 min-h-[44px] font-tech text-xs tracking-[0.12em] text-[#858585] hover:text-[#F5F5F5] uppercase"
              >
                <span>Issues</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Polished Copyable Git Clone Bar */}
        <div className="mb-8 relative overflow-hidden border border-[#282828] bg-gradient-to-r from-[#0B0B0B] via-[#090909] to-[#0B0B0B] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 overflow-x-auto font-ascii text-xs sm:text-sm">
            <span className="text-[var(--accent)] select-none">$</span>
            <code className="text-[#F5F5F5] whitespace-nowrap">{CLONE_CMD}</code>
          </div>
          <button
            type="button"
            onClick={handleCopyClone}
            className={`cursor-target inline-flex items-center justify-center gap-2 border px-4 py-2 min-h-[44px] font-tech text-xs tracking-[0.14em] uppercase shrink-0 transition-all duration-200 ${
              copied
                ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                : "border-[#2A2A2A] bg-[#030303] text-[#F5F5F5] hover:border-[#D4D4D4]"
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "COPIED" : "COPY"}</span>
          </button>
          <span className="visually-hidden" aria-live="polite">
            {copied ? "Git clone command copied to clipboard." : ""}
          </span>
        </div>

        {/* Verified GitHub Numeric Counts (Never substitute 0 for loading or unavailable) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-[#1E1E1E] border border-[#222222] mb-10 font-tech">
          <div className="bg-[#090909] p-4">
            <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#858585] uppercase">
              <Star className="h-3 w-3 text-[var(--accent)]" />
              <span>STARS</span>
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
              {renderMetric(data?.stars)}
            </div>
          </div>

          <div className="bg-[#090909] p-4">
            <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#858585] uppercase">
              <GitFork className="h-3 w-3 text-[var(--accent)]" />
              <span>FORKS</span>
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
              {renderMetric(data?.forks)}
            </div>
          </div>

          <div className="bg-[#090909] p-4">
            <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#858585] uppercase">
              <Users className="h-3 w-3 text-[var(--accent)]" />
              <span>CONTRIBUTORS</span>
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
              {renderMetric(data?.contributors.length ?? null, true)}
            </div>
          </div>

          <div className="bg-[#090909] p-4">
            <div className="text-[10px] tracking-[0.16em] text-[#858585] uppercase">
              OPEN ISSUES
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
              {renderMetric(data?.openIssuesCount)}
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 bg-[#090909] p-4">
            <div className="text-[10px] tracking-[0.16em] text-[#858585] uppercase">
              LATEST RELEASE
            </div>
            <div className="mt-2 font-tech text-xs text-[#F5F5F5]">
              {loading && !data ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-6 w-24 animate-pulse border border-[#222222] bg-[#141414]"
                />
              ) : data?.latestRelease ? (
                <a
                  href={data.latestRelease.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline font-semibold"
                >
                  <span>{data.latestRelease.tagName}</span>
                  <span className="border border-[var(--accent)]/40 px-1 py-0.5 text-[9px]">LATEST</span>
                </a>
              ) : (
                <span className="text-[#858585]">UNAVAILABLE</span>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Release Timeline (v1.2, v1.1, v1.0 & any future tags) */}
        <div className="mb-10 border border-[#242424] bg-[#060606] p-5 sm:p-6">
          <ReleaseTimeline
            data={data}
            loading={loading}
            onRefresh={() => void loadTelemetry(true)}
          />
        </div>

        {/* Commits, Languages & Contributors */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-[#1E1E1E] border border-[#222222] font-tech">
          <div className="lg:col-span-7 bg-[#080808] p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between text-[10px] tracking-[0.18em] text-[#858585] uppercase">
              <span className="flex items-center gap-2">
                <GitCommit className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>LATEST COMMITS {"//"} {data?.defaultBranch ?? "main"}</span>
              </span>
              <span>{data?.licenseName ?? "MIT"}</span>
            </div>

            {data?.latestCommits.length ? (
              <ul className="space-y-3">
                {data.latestCommits.map((commit) => (
                  <li
                    key={commit.sha}
                    className="border-b border-[#161616] pb-3 last:border-b-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5"
                  >
                    <a
                      href={commit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-target text-xs text-[#F5F5F5] hover:text-[var(--accent)] transition-colors break-words"
                    >
                      <code className="mr-2 text-[var(--accent)]">{commit.sha}</code>
                      {commit.message}
                    </a>
                    <span className="text-[10px] tracking-[0.12em] text-[#858585] shrink-0">
                      {formatDate(commit.date)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : loading ? (
              <div className="space-y-2.5" aria-busy="true">
                {[0, 1, 2].map((n) => (
                  <div key={n} className="h-8 animate-pulse bg-[#121212] border border-[#1E1E1E]" />
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#858585]">
                Live commit feed temporarily unavailable due to API limits.
              </p>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#080808] p-5 sm:p-6 space-y-6">
            <div>
              <div className="mb-3 text-[10px] tracking-[0.18em] text-[#858585] uppercase">
                PRIMARY LANGUAGES
              </div>
              {data?.languages.length ? (
                <div className="space-y-2.5">
                  <div className="flex h-1.5 w-full overflow-hidden border border-[#222222] bg-[#0D0D0D]">
                    {data.languages.map((lang, i) => (
                      <div
                        key={lang.name}
                        style={{
                          width: `${lang.percent}%`,
                          backgroundColor:
                            i === 0 ? "#F5F5F5" : i === 1 ? "var(--accent)" : "#666666",
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {data.languages.map((lang, i) => (
                      <span key={lang.name} className="text-[#D4D4D4]">
                        <span
                          className="inline-block mr-1.5 h-2 w-2"
                          style={{
                            backgroundColor:
                              i === 0 ? "#F5F5F5" : i === 1 ? "var(--accent)" : "#666666",
                          }}
                        />
                        {lang.name} <span className="text-[#858585]">{lang.percent}%</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : loading ? (
                <div className="h-10 animate-pulse bg-[#121212] border border-[#1E1E1E]" />
              ) : (
                <p className="text-xs text-[#858585]">Unavailable while offline or rate-limited.</p>
              )}
            </div>

            <div>
              <div className="mb-3 text-[10px] tracking-[0.18em] text-[#858585] uppercase">
                CONTRIBUTORS
              </div>
              {data?.contributors.length ? (
                <div className="flex flex-wrap gap-2">
                  {data.contributors.map((contrib) => (
                    <a
                      key={contrib.login}
                      href={contrib.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-target inline-flex items-center gap-2 border border-[#222222] bg-[#0E0E0E] px-2.5 py-1.5 text-xs text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors"
                    >
                      <img
                        src={contrib.avatarUrl}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 border border-[#222222]"
                      />
                      <span>@{contrib.login}</span>
                      <span className="text-[10px] text-[#858585]">({contrib.contributions})</span>
                    </a>
                  ))}
                </div>
              ) : loading ? (
                <div className="h-10 animate-pulse bg-[#121212] border border-[#1E1E1E]" />
              ) : (
                <p className="text-xs text-[#858585]">Contributor list temporarily unavailable.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
