import React from "react";
import { LOGO_PALETTE, OFFICIAL_LOGO_MATRIX } from "@/config/brand";

interface CactusLogoProps {
  size?: number;
  withFrame?: boolean;
  className?: string;
  title?: string;
  decorative?: boolean;
}

/**
 * Renders the official CACTUS VISION pixel-art saguaro logo directly from
 * the verified 25x42 pixel matrix, preserving exact proportions, shading, and spines.
 */
export function CactusLogo({
  size = 38,
  withFrame = true,
  className = "",
  title = "CACTUS VISION official pixel-art logo",
  decorative = false,
}: CactusLogoProps) {
  const height = Math.round((size * 42) / 25);

  const rects: React.ReactNode[] = [];
  OFFICIAL_LOGO_MATRIX.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== ".") {
        rects.push(
          <rect
            key={`${x}-${y}`}
            x={withFrame ? x + 12 : x}
            y={withFrame ? y + 4 : y}
            width={1}
            height={1}
            fill={LOGO_PALETTE[ch]}
          />
        );
      }
    }
  });

  const viewBox = withFrame ? "0 0 50 50" : "0 0 25 42";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={withFrame ? size : size}
      height={withFrame ? size : height}
      shapeRendering="crispEdges"
      className={className}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
    >
      {!decorative && <title>{title}</title>}
      {withFrame && <rect width="50" height="50" fill="#050505" />}
      {rects}
    </svg>
  );
}
