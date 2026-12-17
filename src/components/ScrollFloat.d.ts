import type { ReactNode, RefObject } from "react";

export interface ScrollFloatProps {
  children: ReactNode;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  containerClassName?: string;
  textClassName?: string;
  effect?: "float" | "wave" | "spread" | "flip";
  splitBy?: "chars" | "words";
  direction?: "up" | "down";
  order?: "start" | "center" | "end" | "edges" | "random";
  fromColor?: string;
  animationDuration?: number;
  ease?: string;
  scrollStart?: string;
  scrollEnd?: string;
  stagger?: number;
  distance?: number;
  stretch?: number;
  smoothing?: number;
}

export default function ScrollFloat(props: ScrollFloatProps): React.JSX.Element;
