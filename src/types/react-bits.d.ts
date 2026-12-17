import type { ButtonHTMLAttributes, CSSProperties, MouseEventHandler, ReactNode, RefObject } from "react";

declare module "@/components/SpecularButton" {
  export interface SpecularButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "style"> {
    children?: ReactNode;
    size?: "sm" | "md" | "lg";
    radius?: number;
    tint?: string;
    tintOpacity?: number;
    blur?: number;
    textColor?: string;
    lineColor?: string;
    baseColor?: string;
    intensity?: number;
    idleIntensity?: number;
    shineSize?: number;
    shineFade?: number;
    thickness?: number;
    glow?: number;
    speed?: number;
    followMouse?: boolean;
    proximity?: number;
    autoAnimate?: boolean;
    disabled?: boolean;
    onClick?: MouseEventHandler<HTMLButtonElement>;
    className?: string;
    type?: "button" | "submit" | "reset";
    style?: CSSProperties;
  }
  export default function SpecularButton(props: SpecularButtonProps): React.JSX.Element;
}

declare module "@/components/GooeyNav" {
  export interface GooeyNavItem {
    label: string;
    href?: string;
    icon?: ReactNode;
  }
  export interface GooeyNavProps {
    items?: GooeyNavItem[];
    initialActiveIndex?: number;
    activeIndex?: number;
    onChange?: (index: number, item: GooeyNavItem) => void;
    theme?: "dark" | "light";
    color?: string;
    activeTextColor?: string;
    colors?: string[];
    size?: "sm" | "md" | "lg";
    frame?: boolean;
    animationTime?: number;
    particleCount?: number;
    timeVariance?: number;
    spread?: number;
    gooeyness?: number;
    wobble?: number;
    hoverEffect?: boolean;
    className?: string;
    style?: CSSProperties;
  }
  export default function GooeyNav(props: GooeyNavProps): React.JSX.Element;
}

declare module "@/components/DecryptedText" {
  export interface DecryptedTextProps {
    text: string;
    speed?: number;
    maxIterations?: number;
    sequential?: boolean;
    revealDirection?: "start" | "end" | "center" | "random";
    useOriginalCharsOnly?: boolean;
    characters?: string;
    className?: string;
    parentClassName?: string;
    encryptedClassName?: string;
    animateOn?: "hover" | "view" | "inViewHover" | "click";
    clickMode?: "once" | "toggle";
    effect?: "scramble" | "fade" | "flip";
    scrambleColor?: string;
    loop?: boolean;
    loopDelay?: number;
    hoverRadius?: number;
    [key: string]: unknown;
  }
  export default function DecryptedText(props: DecryptedTextProps): React.JSX.Element;
}

declare module "@/components/ScrollReveal" {
  export interface ScrollRevealProps {
    as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
    children: ReactNode;
    scrollContainerRef?: RefObject<HTMLElement | null>;
    enableBlur?: boolean;
    baseOpacity?: number;
    baseRotation?: number;
    blurStrength?: number;
    baseOffset?: number;
    stagger?: number;
    smoothing?: number;
    splitBy?: "words" | "chars" | "lines";
    effect?: "fade" | "rise" | "flip" | "scale";
    mode?: "scrub" | "enter";
    duration?: number;
    highlightColor?: string;
    containerClassName?: string;
    textClassName?: string;
    rotationEnd?: string;
    wordAnimationEnd?: string;
  }
  export default function ScrollReveal(props: ScrollRevealProps): React.JSX.Element;
}

declare module "@/components/CountUp" {
  export interface CountUpProps {
    to: number;
    from?: number;
    direction?: "up" | "down";
    delay?: number;
    duration?: number;
    className?: string;
    style?: CSSProperties;
    startWhen?: boolean;
    separator?: string;
    prefix?: string;
    suffix?: string;
    mode?: "count" | "roll";
    easing?: "linear" | "easeOut" | "expo" | "spring";
    decimals?: number;
    format?: "standard" | "compact";
    trigger?: "view" | "load";
    replayOnHover?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }
  export default function CountUp(props: CountUpProps): React.JSX.Element;
}

declare module "@/components/PixelTransition" {
  export interface PixelTransitionProps {
    firstContent: ReactNode;
    secondContent: ReactNode;
    gridSize?: number;
    pixelColor?: string;
    mosaic?: number;
    animationStepDuration?: number;
    pattern?: "random" | "dither" | "ripple" | "wipe";
    randomness?: number;
    pixelAnimation?: "pop" | "grow" | "fade";
    pixelShape?: "square" | "rounded" | "circle";
    gap?: number;
    fps?: number;
    trigger?: "hover" | "click";
    active?: boolean;
    once?: boolean;
    onActiveChange?: (active: boolean) => void;
    aspectRatio?: string;
    className?: string;
    style?: CSSProperties;
  }
  export default function PixelTransition(props: PixelTransitionProps): React.JSX.Element;
}

declare module "@/components/SpotlightCard" {
  export interface SpotlightCardProps {
    children: ReactNode;
    className?: string;
    style?: CSSProperties;
    spotlightColor?: string;
    intensity?: number;
    spotlightSize?: number;
    softness?: number;
    shape?: "circle" | "beam";
    borderGlow?: number;
    proximity?: number;
    smoothing?: number;
    ambient?: boolean;
    flare?: boolean;
    grain?: number;
    theme?: "dark" | "light";
    [key: string]: unknown;
  }
  export default function SpotlightCard(props: SpotlightCardProps): React.JSX.Element;
}

declare module "@/components/LogoLoop" {
  export interface LogoLoopItem {
    node?: ReactNode;
    src?: string;
    srcSet?: string;
    sizes?: string;
    width?: number;
    height?: number;
    alt?: string;
    title?: string;
    ariaLabel?: string;
    href?: string;
    hoverColor?: string;
  }
  export interface LogoLoopProps {
    logos: LogoLoopItem[];
    speed?: number;
    direction?: "left" | "right" | "up" | "down";
    width?: string | number;
    logoHeight?: number;
    gap?: number;
    pauseOnHover?: boolean;
    hoverSpeed?: number;
    fadeOut?: boolean;
    fadeOutWidth?: number;
    scaleOnHover?: boolean;
    layout?: "line" | "wave" | "arc" | "orbit";
    bend?: number;
    focus?: number;
    magnify?: number;
    tiltX?: number;
    tiltY?: number;
    step?: boolean;
    muted?: number;
    labels?: "none" | "inline" | "below" | "hover";
    draggable?: boolean;
    scrollBoost?: number;
    intro?: boolean;
    renderItem?: (item: LogoLoopItem, key: string) => ReactNode;
    ariaLabel?: string;
    className?: string;
    style?: CSSProperties;
  }
  export const LogoLoop: React.NamedExoticComponent<LogoLoopProps>;
  export default LogoLoop;
}

declare module "@/components/TargetCursor" {
  export interface TargetCursorProps {
    targetSelector?: string;
    cursorColor?: string;
    cursorColorOnTarget?: string;
    spinDuration?: number;
    hoverDuration?: number;
    parallaxOn?: boolean;
    hideDefaultCursor?: boolean;
    size?: number;
    cornerSize?: number;
    thickness?: number;
    padding?: number;
    matchRadius?: boolean;
    dotSize?: number;
    blendMode?: CSSProperties["mixBlendMode"];
    showLabel?: boolean;
    clickEffect?: boolean;
    container?: RefObject<HTMLElement | null> | HTMLElement | null;
  }
  export default function TargetCursor(props: TargetCursorProps): React.JSX.Element | null;
}

declare module "@/components/StaggeredMenu" {
  export interface StaggeredMenuItem {
    label: string;
    link: string;
    ariaLabel?: string;
  }
  export interface StaggeredMenuSocialItem {
    label: string;
    link: string;
  }
  export interface StaggeredMenuProps {
    position?: "left" | "right";
    colors?: string[];
    items?: StaggeredMenuItem[];
    socialItems?: StaggeredMenuSocialItem[];
    displaySocials?: boolean;
    displayItemNumbering?: boolean;
    className?: string;
    logoUrl?: string;
    menuButtonColor?: string;
    openMenuButtonColor?: string;
    accentColor?: string;
    changeMenuColorOnOpen?: boolean;
    isFixed?: boolean;
    closeOnClickAway?: boolean;
    onMenuOpen?: () => void;
    onMenuClose?: () => void;
  }
  export const StaggeredMenu: React.FC<StaggeredMenuProps>;
  export default StaggeredMenu;
}
