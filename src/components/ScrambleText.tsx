"use client";

import React, { useEffect, useRef, useState } from "react";

interface ScrambleTextProps {
  text: string;
  active?: boolean;
  className?: string;
}

const GLYPHS = "@#%&$80Oo+=-:.*";

export function ScrambleText({ text, active = false, className = "" }: ScrambleTextProps) {
  const [scrambled, setScrambled] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);

  const runScramble = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const duration = 230;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const locked = Math.floor(progress * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || i < locked) {
          out += ch;
        } else {
          out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
      }
      if (progress < 1) {
        setScrambled(out);
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setScrambled(null);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (!active) return;
    const id = requestAnimationFrame(() => runScramble());
    return () => {
      cancelAnimationFrame(id);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <span className={className} onMouseEnter={runScramble} onFocus={runScramble}>
      {scrambled ?? text}
    </span>
  );
}
