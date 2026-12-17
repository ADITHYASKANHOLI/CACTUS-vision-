import React from "react";
import type { Metadata } from "next";
import { SPROUT_API_ENDPOINTS, SPROUT_GPIO_TABLE } from "@/config/research";
import { VISION_MODELS } from "@/config/models";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Technical flashing guide, ESP-IDF 5.5.6 build instructions, GC2145 GPIO pinout, and lfm_project C API reference for CACTUS VISION Sprout.",
};

export default function DocumentationPage() {
  const sprout = VISION_MODELS.find((m) => m.slug === "sprout");

  return (
    <div className="pt-28 pb-20 px-4 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1160px] space-y-12 font-tech">
        <header className="border-b border-[#1A1A1A] pb-8">
          <div className="text-xs tracking-[0.2em] text-[var(--accent)] uppercase">
            [ DOCUMENTATION // SPROUT ESP32-S3 ]
          </div>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F2F2ED] uppercase">
            TECHNICAL REFERENCE &amp; FLASHING
          </h1>
          <p className="mt-3 max-w-2xl text-xs sm:text-sm text-[#A8A8A0] leading-relaxed">
            Verified build steps, UART flashing commands, hardware pin mappings, and C projection
            API directly aligned with <code className="text-[#F2F2ED]">CACTUSvision/CACTUS-VISION</code>.
          </p>
        </header>

        {/* Quick Flash */}
        <section id="sprout" className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#F2F2ED] uppercase">
            1. Flash Standalone Patch Self-Test (`0x0`)
          </h2>
          <div className="border border-[#1A1A1A] bg-[#070707] p-5 space-y-3 text-xs">
            <p className="text-[#D4D4CE] leading-relaxed">
              Flash <code className="text-[var(--accent)]">firmware/Cactus-Vision-Sprout-Selftest.bin</code>{" "}
              at address <code className="text-[#F2F2ED]">0x0</code>, then open UART0 at{" "}
              <code className="text-[#F2F2ED]">115200 baud</code> and press EN/RST to verify{" "}
              <code className="text-[var(--accent)]">PATCH SELF-TEST PASS: 768 features</code>.
            </p>
            <pre className="overflow-x-auto bg-[#050505] border border-[#1A1A1A] p-4 text-[11px] text-[#4ADE80]">
{`python3 -m venv .venv && source .venv/bin/activate
python -m pip install "esptool>=5,<6" pyserial
python -m esptool --chip esp32s3 --port "$PORT" --baud 115200 write-flash 0x0 firmware/Cactus-Vision-Sprout-Selftest.bin
python -m serial.tools.miniterm "$PORT" 115200`}
            </pre>
            {sprout?.firmware && (
              <div className="text-[11px] text-[#737373]">
                Published SHA-256: <code className="text-[#F2F2ED] break-all">{sprout.firmware.sha256}</code>
              </div>
            )}
          </div>
        </section>

        {/* Build Camera App */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#F2F2ED] uppercase">
            2. Build GC2145 Camera &amp; ESPDet-Pico App (ESP-IDF 5.5.6)
          </h2>
          <pre className="overflow-x-auto bg-[#070707] border border-[#1A1A1A] p-5 text-[11px] text-[#F2F2ED]">
{`git clone https://github.com/CACTUSvision/CACTUS-VISION.git
cd CACTUS-VISION/examples/gc2145-camera
idf.py set-target esp32s3
idf.py build
idf.py -p YOUR_SERIAL_PORT flash monitor`}
          </pre>
        </section>

        {/* C API */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#F2F2ED] uppercase">
            3. Embedded Patch Projection C API (`main/patch.h`)
          </h2>
          <pre className="overflow-x-auto bg-[#070707] border border-[#1A1A1A] p-5 text-[11px] text-[#D4D4CE]">
{`#define LFM_FEATURES 768
typedef enum { LFM_RGB888, LFM_RGB565_BE, LFM_RGB565_LE } lfm_format;

int lfm_project(const uint8_t *weights, size_t weight_bytes,
                const uint8_t *pixels, size_t available,
                size_t stride, lfm_format format,
                float out[LFM_FEATURES], float scratch[LFM_FEATURES]);`}
          </pre>
        </section>

        {/* GPIO & HTTP Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="border border-[#1A1A1A] bg-[#060606]">
            <h2 className="border-b border-[#1A1A1A] px-5 py-3 text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
              GC2145 TESTED CARRIER PINOUT
            </h2>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-[#141414]">
                {SPROUT_GPIO_TABLE.map((row) => (
                  <tr key={row.signal}>
                    <th scope="row" className="px-5 py-3 text-[#737373] font-normal">
                      {row.signal}
                    </th>
                    <td className="px-5 py-3 text-[#F2F2ED]">{row.gpio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="border border-[#1A1A1A] bg-[#060606]">
            <h2 className="border-b border-[#1A1A1A] px-5 py-3 text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
              OFFLINE DASHBOARD ROUTES (192.168.4.1)
            </h2>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-[#141414]">
                {SPROUT_API_ENDPOINTS.map((ep) => (
                  <tr key={ep.route}>
                    <th scope="row" className="px-5 py-3 text-[var(--accent)] font-normal whitespace-nowrap">
                      {ep.route}
                    </th>
                    <td className="px-5 py-3 text-[#D4D4CE]">{ep.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
