export type ModelStatus = "Experimental Prototype" | "Research Concept";

export interface ModelSpecItem {
  label: string;
  value: string;
  note?: string;
}

export interface MemoryBreakdownRow {
  component: string;
  size: string;
  runsOnDevice: boolean;
  note: string;
}

export interface FirmwareDownloadInfo {
  archiveName: string;
  archiveUrl: string;
  selftestBinary: string;
  flashAddress: string;
  sha256: string;
  webFlasherUrl: string;
  licenseSummary: string;
}

export interface VisionModelConfig {
  id: string;
  code: string;
  slug: "sprout" | "argus" | string;
  name: string;
  status: ModelStatus;
  shortTagline: string;
  description: string;
  extendedDescription: string;
  visualType: "sprout-mascot" | "argus-spectral";
  artworkPath: string;
  artworkAlt: string;
  specs: ModelSpecItem[];
  memoryBreakdown?: MemoryBreakdownRow[];
  caveat: string;
  firmware?: FirmwareDownloadInfo;
  actions: {
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel?: string;
    secondaryAction?: "firmware-modal";
    tertiaryLabel?: string;
    tertiaryHref?: string;
  };
}

/**
 * Modular Vision Model Registry.
 * Append a new VisionModelConfig entry here to surface future models in both
 * the homepage horizontal showcase and the /models/[slug] routes.
 */
export const VISION_MODELS: VisionModelConfig[] = [
  {
    id: "model-001",
    code: "MODEL 001",
    slug: "sprout",
    name: "SPROUT",
    status: "Experimental Prototype",
    shortTagline: "Offline Embedded Computer Vision on ESP32-S3",
    description:
      "A compact embedded computer vision project designed to explore offline visual intelligence on ESP32-S3 microcontrollers.",
    extendedDescription:
      "Sprout combines a GC2145 RGB565 camera pipeline, device-hosted WPA2 dashboard (192.168.4.1), Espressif's ESPDet-Pico pedestrian detector, and an extracted 16×16 learned patch projection from Liquid AI's LFM2-VL-450M vision encoder.",
    visualType: "sprout-mascot",
    artworkPath: "/images/sprout-mascot.png",
    artworkAlt:
      "Sprout pixel-art cactus mascot with a single camera-lens eye, waving arm, and brown shoes",
    specs: [
      { label: "MCU TARGET", value: "ESP32-S3 N16R8", note: "Dual-core Xtensa LX7" },
      { label: "FLASH STORAGE", value: "16 MB Flash", note: "DIO 80 MHz · 3 MiB app slot" },
      { label: "PSRAM", value: "8 MB PSRAM", note: "Octal PSRAM DMA buffers" },
      { label: "IMAGE SENSOR", value: "GC2145 Camera Sensor", note: "PID 0x2145 @ SCCB 0x3c" },
      {
        label: "APP FIRMWARE",
        value: "3.11 MB Camera Application Firmware",
        note: "3,108,928 bytes compiled ESP-IDF v5.5.6",
      },
      { label: "CAPTURE RESOLUTION", value: "160 × 120 Image Processing", note: "RGB565 (38,400 bytes/frame)" },
      {
        label: "PERSON DETECTOR",
        value: "ESPDet-Pico Person Detection",
        note: "Espressif pedestrian_detect 0.3.4 (224×224 input)",
      },
      {
        label: "PATCH ENCODER",
        value: "768-Dimensional Patch Features",
        note: "16×16 central crop · projection.bin (1.18 MB)",
      },
      {
        label: "INTERFACE",
        value: "Offline Camera Dashboard",
        note: "SoftAP Cactus-Vision-XXXX · /capture.jpg · /people.jpg · /frame",
      },
    ],
    memoryBreakdown: [
      {
        component: "LiquidAI/LFM2-VL-450M (Full Checkpoint)",
        size: "450,822,656 params · 214.97 MiB (4-bit)",
        runsOnDevice: false,
        note: "Does NOT fit or run on ESP32-S3 (16 MB flash / 8 MB PSRAM).",
      },
      {
        component: "Extracted patch_embedding (projection.bin)",
        size: "1.18 MB (1,181,184 bytes BF16)",
        runsOnDevice: true,
        note: "First learned 16×16 → 768 affine layer only; verified in QEMU (max err 3.93e-6).",
      },
      {
        component: "Camera Application Binary (sprout_camera.bin)",
        size: "3.11 MB (3,108,928 bytes)",
        runsOnDevice: true,
        note: "Complete ESP-IDF v5.5.6 firmware including GC2145, SoftAP, ESPDet-Pico & projection.",
      },
      {
        component: "Patch Self-Test Merged Image",
        size: "1.44 MB (1,442,448 bytes)",
        runsOnDevice: true,
        note: "Standalone flashable image at offset 0x0 exercising lfm_project over UART0.",
      },
    ],
    caveat:
      "Architecture Transparency: Sprout does NOT run the full 450M-parameter LFM2-VL-450M language/vision model on the ESP32-S3. Only the 1.18 MB BF16 patch projection layer and Espressif's ESPDet-Pico pedestrian detector reside in the 3.11 MB camera firmware.",
    firmware: {
      archiveName: "Cactus-Vision-Sprout-ESP32S3.zip",
      archiveUrl:
        "https://raw.githubusercontent.com/CACTUSvision/CACTUS-VISION/main/firmware/Cactus-Vision-Sprout-ESP32S3.zip",
      selftestBinary: "firmware/Cactus-Vision-Sprout-Selftest.bin",
      flashAddress: "0x0",
      sha256: "a9375e8d659f41f4a2a98a2cebe403f16094170104aa2cc0cdbf48b9dee8e6cb",
      webFlasherUrl: "https://espressif.github.io/esptool-js/",
      licenseSummary:
        "Original Sprout firmware is MIT-licensed. Extracted LFM2-VL-450M projection tensors carry Liquid AI's LFM Open License v1.0.",
    },
    actions: {
      primaryLabel: "VIEW DOCUMENTATION",
      primaryHref: "/documentation#sprout",
      secondaryLabel: "DOWNLOAD FIRMWARE",
      secondaryAction: "firmware-modal",
      tertiaryLabel: "SOURCE CODE",
      tertiaryHref: "https://github.com/CACTUSvision/CACTUS-VISION",
    },
  },
  {
    id: "model-002",
    code: "MODEL 002",
    slug: "argus",
    name: "ARGUS",
    status: "Research Concept",
    shortTagline: "Experimental Optical & Infrared Multimodal Vision Research",
    description:
      "An experimental multimodal vision research concept exploring visible-light optical sensing alongside infrared and thermal-spectrum representations.",
    extendedDescription:
      "Named after Argus Panoptes—the all-seeing guardian of Greek mythology—ARGUS investigates how multi-band optical and thermal cues might fuse cleanly under severe compute, bandwidth, and power constraints.",
    visualType: "argus-spectral",
    artworkPath: "/images/argus-monochrome.png",
    artworkAlt:
      "Monochrome pixel-art mythological bust of Argus Panoptes with a third eye on the brow",
    specs: [
      { label: "PROJECT STAGE", value: "Research Concept", note: "Early conceptual exploration" },
      { label: "MODALITY FOCUS", value: "Optical + Infrared", note: "Visible & thermal-inspired fusion" },
      { label: "VISUAL IDENTITY", value: "Argus Panoptes", note: "Monochrome pixelated mythological bust" },
      { label: "TARGET BENCHMARKS", value: "Not Yet Published", note: "No unverified claims reported" },
      { label: "HARDWARE TARGET", value: "Under Evaluation", note: "Sensor & SoC architecture unannounced" },
      { label: "RELEASE TIMELINE", value: "Unannounced", note: "Open research notes forthcoming" },
    ],
    caveat:
      "Verification Notice: ARGUS is strictly an early-stage research concept. No hardware benchmarks, accuracy numbers, production firmware, or release dates are published or claimed.",
    actions: {
      primaryLabel: "EXPLORE RESEARCH",
      primaryHref: "/research#argus",
    },
  },
];
