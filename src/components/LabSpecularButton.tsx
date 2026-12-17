"use client";

import React from "react";
import SpecularButton, { type SpecularButtonProps } from "@/components/SpecularButton";
import { soundEngine } from "@/lib/audio";

/**
 * Reusable wrapper around React Bits SpecularButton preserving the required
 * dark metallic specular rim configuration across high-priority lab actions.
 */
export function LabSpecularButton({
  children,
  onClick,
  className = "",
  type = "button",
  disabled = false,
  ...rest
}: Omit<SpecularButtonProps, "size" | "radius" | "tint" | "tintOpacity" | "textColor" | "lineColor" | "baseColor">) {
  return (
    <SpecularButton
      size="lg"
      radius={18}
      tint="#ffffff"
      tintOpacity={0.04}
      textColor="#f5f5f5"
      lineColor="#ffffff"
      baseColor="#525252"
      intensity={1}
      idleIntensity={0.35}
      shineSize={10}
      shineFade={34}
      thickness={1.2}
      glow={1}
      followMouse
      proximity={250}
      type={type}
      disabled={disabled}
      onClick={(e) => {
        soundEngine.playClick();
        onClick?.(e);
      }}
      className={`font-tech text-xs sm:text-[13px] tracking-[0.14em] uppercase ${className}`}
      {...rest}
    >
      {children}
    </SpecularButton>
  );
}
