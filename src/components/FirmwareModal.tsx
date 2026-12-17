"use client";

import React, { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Copy, Download, ExternalLink, X } from "lucide-react";
import type { FirmwareDownloadInfo } from "@/config/models";
import type { GitHubRepoTelemetry } from "@/lib/github";
import { soundEngine } from "@/lib/audio";

interface FirmwareModalProps {
  open: boolean;
  onClose: () => void;
  firmware: FirmwareDownloadInfo;
  modelName: string;
  githubData?: GitHubRepoTelemetry | null;
}

export function FirmwareModal({
  open,
  onClose,
  firmware,
  modelName,
  githubData,
}: FirmwareModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedSha, setCopiedSha] = useState(false);

  const firmwareReleases = (githubData?.releases ?? []).filter(
    (r) => r.firmwareLinks.length > 0
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const copyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(firmware.sha256);
      setCopiedSha(true);
      soundEngine.playClick();
      window.setTimeout(() => setCopiedSha(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="firmware-modal-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      className="w-full max-w-2xl bg-[#070707] border border-[#262626] text-[#F5F5F5]"
    >
      <div className="flex items-center justify-between border-b border-[#242424] px-5 py-4">
        <div>
          <span className="font-tech text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
            VERIFIED FIRMWARE DISTRIBUTIONS
          </span>
          <h1
            id="firmware-modal-title"
            className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]"
          >
            {modelName} · ESP32-S3 FIRMWARE PACKAGES
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close firmware dialog"
          className="inline-flex h-11 w-11 items-center justify-center border border-[#242424] text-[#858585] hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 p-5 sm:p-6 font-tech text-xs overflow-y-auto max-h-[75dvh]">
        {/* Published Release Firmware Links (e.g. v1.2 GC2145 & v1.0 Selftest) */}
        {firmwareReleases.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[10px] tracking-[0.16em] text-[var(--accent)] uppercase">
              PUBLISHED RELEASE FIRMWARE PACKAGES
            </div>
            {firmwareReleases.map((rel) => (
              <div
                key={rel.tagName}
                className="border border-[#242424] bg-[#090909] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-[#F5F5F5] font-medium">
                    <span>{rel.name}</span>
                    {rel.isLatest && (
                      <span className="border border-[var(--accent)]/60 px-1.5 py-0.5 text-[9px] text-[var(--accent)]">
                        LATEST
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-[#858585] line-clamp-2">
                    {rel.notesText}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {rel.firmwareLinks.map((fw) => (
                    <a
                      key={fw.url}
                      href={fw.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[var(--accent)] px-3 py-2 text-[11px] font-semibold text-[#030303] hover:opacity-90 uppercase"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{fw.fileName}</span>
                    </a>
                  ))}
                  {rel.docsUrl && (
                    <a
                      href={rel.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#242424] px-2.5 py-2 text-[10px] text-[#F5F5F5] hover:border-[#F5F5F5]"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>GUIDE</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-[#D4D4D4] leading-relaxed">
          Standalone self-test archive contains{" "}
          <code className="text-[var(--accent)]">{firmware.selftestBinary}</code> (offset{" "}
          <code className="text-[#F5F5F5]">{firmware.flashAddress}</code>). For camera hotspot +
          ESPDet-Pico person detection, flash the GC2145 ZIP from SPROUT v1.2 at{" "}
          <code>0x0</code> (full install) or <code>0x10000</code> (3 MiB app slot).
        </p>

        <div className="border border-[#242424] bg-[#030303] p-4 space-y-2">
          <div className="flex items-center justify-between text-[10px] tracking-[0.16em] text-[#858585]">
            <span>SHA-256 ({firmware.selftestBinary})</span>
            <button
              type="button"
              onClick={copyChecksum}
              className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
            >
              {copiedSha ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copiedSha ? "COPIED" : "COPY SHA-256"}</span>
            </button>
          </div>
          <code className="block break-all text-[11px] text-[#F5F5F5]">{firmware.sha256}</code>
        </div>

        <div className="border border-[#242424] bg-[#030303] p-4 space-y-2">
          <div className="text-[10px] tracking-[0.16em] text-[#858585]">
            TERMINAL FLASH COMMAND (ESPTOOL)
          </div>
          <pre className="overflow-x-auto text-[11px] text-[#4ADE80]">
            {`python -m esptool --chip esp32s3 --port "$PORT" --baud 115200 write-flash ${firmware.flashAddress} ${firmware.selftestBinary}`}
          </pre>
        </div>

        <p className="text-[11px] text-[#858585] leading-relaxed">{firmware.licenseSummary}</p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href={firmware.archiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[var(--accent)] px-5 py-3 min-h-[44px] font-semibold tracking-[0.12em] text-[#030303] hover:opacity-90 uppercase transition-opacity"
          >
            <Download className="h-4 w-4" />
            <span>DOWNLOAD SELF-TEST ZIP</span>
          </a>

          <a
            href={firmware.webFlasherUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-[#242424] px-4 py-3 min-h-[44px] tracking-[0.12em] text-[#F5F5F5] hover:border-[var(--accent)] uppercase transition-colors"
          >
            <span>ESPRESSIF WEB FLASHER</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </dialog>
  );
}
