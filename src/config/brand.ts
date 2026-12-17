export const BRAND = {
  name: "CACTUS VISION",
  tagline: "Intelligence at the Edge.",
  secondaryTagline: "Making machines see more with less.",
  summary:
    "An open-source research and engineering initiative building computer vision systems for resource-constrained hardware.",
  githubUrl: "https://github.com/CACTUSvision/CACTUS-VISION",
  githubOwner: "CACTUSvision",
  githubRepo: "CACTUS-VISION",
  email: "cactusvisionofficial@gmail.com",
  copyrightYear: 2026,
  origin: "College of Engineering Vadakara · Open-Source Edge Lab",
} as const;

export const NAV_ITEMS = [
  { index: "01", label: "HOME", href: "/" },
  { index: "02", label: "RESEARCH", href: "/research" },
  { index: "03", label: "MODELS", href: "/models" },
  { index: "04", label: "OPEN SOURCE", href: "/open-source" },
  { index: "05", label: "JOIN US", href: "/join-us" },
] as const;

export const CONTRIBUTION_AREAS = [
  "Embedded Systems",
  "ESP32 Development",
  "Computer Vision",
  "Machine Learning",
  "Firmware Engineering",
  "Hardware Design",
  "UI/UX Design",
  "Technical Documentation",
] as const;

export type ContributionArea = (typeof CONTRIBUTION_AREAS)[number];

export const RESEARCH_PILLARS = [
  {
    id: "01",
    slug: "edge-ai",
    title: "EDGE ARTIFICIAL INTELLIGENCE",
    subtitle: "Offline inference on sub-watt microcontrollers without cloud round-trips.",
    spec: "LOCAL COMPUTE · ZERO NETWORK DEPENDENCY",
    detail:
      "Investigating deterministic neural network execution, quantized operator selection, and flash-mapped weights inside kilobytes of internal SRAM and single-digit megabytes of PSRAM.",
  },
  {
    id: "02",
    slug: "embedded-vision",
    title: "EMBEDDED COMPUTER VISION",
    subtitle: "Direct sensor acquisition and real-time frame pipelines from camera bus to buffer.",
    spec: "GC2145 RGB565 · 160×120 DMA PIPELINE",
    detail:
      "Engineering stable DMA capture loops, byte-order calibration, bounding-box coordinate projection, and diagnostic browser dashboards directly over device-hosted Wi-Fi.",
  },
  {
    id: "03",
    slug: "tiny-ml",
    title: "TINY MACHINE LEARNING",
    subtitle: "Extracting compact representation layers from multimodal foundations.",
    spec: "BF16 PROJECTION · 768-D FEATURE VECTORS",
    detail:
      "Dissecting vision-language architectures to isolate feasible patch embeddings and lightweight detectors while documenting exact memory bounds transparently.",
  },
  {
    id: "04",
    slug: "resource-efficiency",
    title: "RESOURCE-EFFICIENT COMPUTING",
    subtitle: "Every byte of SRAM, flash partition, and milliwatt accounted for.",
    spec: "3.11 MB FIRMWARE · 8 MB OCTAL PSRAM",
    detail:
      "Designing bounded frame queues, heap-watermark telemetry, and reproducible QEMU + hardware verification rigs so small machines perceive more with less.",
  },
] as const;

/**
 * Exact 25x42 pixel-art matrix of the official CACTUS VISION logo.
 * Legend:
 *   "." = transparent
 *   "W" = crisp #FFFFFF outline & spines
 *   "1" = light left rib (#EBEBEB)
 *   "2" = mid rib (#DADADA)
 *   "3" = shaded right rib (#C8C8C8)
 */
export const OFFICIAL_LOGO_MATRIX: readonly string[] = [
  "............W............",
  ".........................",
  "..........WWWWW..........",
  ".........W11223W.........",
  "........W1122233W........",
  "........W1122233W........",
  ".......WW1122233W........",
  "........W1122233W........",
  "........W1122233W....W...",
  "........W1122233W...WWW..",
  "........W1122233W..W123W.",
  "........W1122233W..W123W.",
  "........W1122233W..W123W.",
  ".......WW1122233W..W123WW",
  "........W1122233W..W123W.",
  "........W1122233W..W123W.",
  "........W1122233WW.W123W.",
  "........W1122233W..W123W.",
  "........W1122233W..W123W.",
  "........W1122233W..W123W.",
  "...WWW..W1122233W..W123W.",
  "..W123W.W1122233WWWW123W.",
  ".W1123W.W11222333111223W.",
  "WW1123W.W1122233311122W..",
  ".W1123W.W112223331112W...",
  ".W1123W.W1122233WWWWWW...",
  ".W11231W11122233W........",
  ".W11222221122233W........",
  "..W1122221122233W........",
  "...W112221122233W........",
  "...WWWWWWW122233W........",
  "........W1122233WW.......",
  "........W1122233W........",
  "........W1122233W........",
  "........W1122233W........",
  ".......WW1122233W........",
  "........W1122233W........",
  "........W1122233W........",
  "........W1122233W........",
  "........W1122233W........",
  "........W1122233W........",
  "........WWWWWWWWW........",
];

export const LOGO_PALETTE: Record<string, string> = {
  W: "#FFFFFF",
  "1": "#EBEBEB",
  "2": "#DADADA",
  "3": "#C8C8C8",
};
