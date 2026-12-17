export interface TrialRecord {
  trial: string;
  verifiedResult: string;
  evidenceScope: string;
  status: "verified" | "partial" | "open";
}

export const SPROUT_VERIFIED_TRIALS: TrialRecord[] = [
  {
    trial: "Sprout Projection Self-Test (QEMU + Host)",
    verifiedResult:
      "5 host fixtures (RGB888 & both RGB565 byte orders) and 4 invalid-input checks passed. ESP32-S3 QEMU validated all 768 output features with max error 3.93391e-06.",
    evidenceScope: "host-tests.txt · target-test.log · projection.bin SHA-256 ab25d685...",
    status: "verified",
  },
  {
    trial: "Standalone Hotspot & Direct PSRAM DMA Boot",
    verifiedResult:
      "Physical ESP32-S3 rev 0.2 booted at 240 MHz (16 MiB flash, 8 MiB octal PSRAM). GC2145 detected at SCCB 0x3c (PID 0x2145); captured 160×120 RGB565 boot frame; HTTP server ready in 2.18 s.",
    evidenceScope: "handover.md · ELF prefix e6554bb33 · SoftAP 192.168.4.1",
    status: "verified",
  },
  {
    trial: "Camera + ESPDet-Pico Detector Compilation",
    verifiedResult:
      "ESP-IDF 5.5.6 resolved 6 pinned components and produced 3,108,928-byte application binary (36,800 bytes headroom in 3 MiB slot); simulated dashboard suite passed.",
    evidenceScope: "handover.md · examples/gc2145-camera/tests/dashboard.mjs",
    status: "partial",
  },
  {
    trial: "Sustained Live People Overlay on Physical Hardware",
    verifiedResult:
      "Live Wi-Fi streaming stability, physical person-detection precision/recall, and USB power metering remain open supervised board trials.",
    evidenceScope: "GitHub Issues #1, #3, #4, #7 · Supervised test plan",
    status: "open",
  },
];

export const SPROUT_GPIO_TABLE = [
  { signal: "XCLK", gpio: "15" },
  { signal: "SCCB SDA / SCL", gpio: "4 / 5" },
  { signal: "D0 – D7", gpio: "11, 9, 8, 10, 12, 18, 17, 16" },
  { signal: "VSYNC / HREF / PCLK", gpio: "6 / 7 / 13" },
  { signal: "BOOT Switch", gpio: "GPIO0 (active-low)" },
] as const;

export const SPROUT_API_ENDPOINTS = [
  { route: "/capture.jpg", desc: "Single 160 × 120 RGB565 → JPEG camera frame" },
  {
    route: "/people.jpg?threshold=70",
    desc: "JPEG with X-People header ([left,top,right,bottom,scorePercent], up to 10 boxes)",
  },
  {
    route: "/frame",
    desc: "3,072 bytes (768 little-endian float32 patch features) followed immediately by source JPEG",
  },
] as const;
