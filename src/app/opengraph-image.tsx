import { ImageResponse } from "next/og";
import { LOGO_PALETTE, OFFICIAL_LOGO_MATRIX } from "@/config/brand";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const pixelRects: Array<{ x: number; y: number; color: string }> = [];
  OFFICIAL_LOGO_MATRIX.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== ".") {
        pixelRects.push({ x, y, color: LOGO_PALETTE[ch] });
      }
    }
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#050505",
          color: "#F2F2ED",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          border: "2px solid #1A1A1A",
          fontFamily: "monospace",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 18,
            letterSpacing: "0.2em",
            color: "#737373",
          }}
        >
          <span>CACTUS VISION // OPEN EDGE LAB</span>
          <span style={{ color: "#A3FF12" }}>● ASCII ENGINE</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
          <svg
            width="150"
            height="252"
            viewBox="0 0 25 42"
            shapeRendering="crispEdges"
          >
            {pixelRects.map((p, idx) => (
              <rect
                key={idx}
                x={p.x}
                y={p.y}
                width={1}
                height={1}
                fill={p.color}
              />
            ))}
          </svg>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              style={{
                fontSize: 64,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.0,
              }}
            >
              INTELLIGENCE AT THE EDGE.
            </div>
            <div style={{ fontSize: 26, color: "#A3FF12" }}>
              Making machines see more with less.
            </div>
            <div style={{ fontSize: 20, color: "#A8A8A0", maxWidth: 680 }}>
              Open-source embedded computer vision, ESP32-S3 hardware prototypes, and TinyML research.
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #1A1A1A",
            paddingTop: 20,
            fontSize: 18,
            color: "#737373",
          }}
        >
          <span>github.com/CACTUSvision/CACTUS-VISION</span>
          <span>SPROUT · ARGUS · 2026</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
