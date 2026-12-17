import type { CSSProperties } from "react";

export interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
  ease?: string;
  splitType?: "chars" | "words" | "lines" | "chars,words" | "words,chars";
  from?: Record<string, unknown>;
  to?: Record<string, unknown>;
  threshold?: number;
  rootMargin?: string;
  textAlign?: CSSProperties["textAlign"];
  tag?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  staggerFrom?: "start" | "center" | "end" | "edges" | "random";
  mask?: boolean;
  effect?: "rise" | "fade" | "blur" | "flip" | "pop" | "skew" | "wave";
  trigger?: "view" | "load" | "hover" | "click";
  loop?: boolean;
  loopDelay?: number;
  hoverEffect?: "none" | "lift" | "wave";
  color?: string;
  accentColor?: string;
  onLetterAnimationComplete?: () => void;
}

export default function SplitText(props: SplitTextProps): React.JSX.Element;
