"use client";

import React, { useCallback, useRef, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Github, Terminal, Volume2, VolumeX } from "lucide-react";
import { BRAND } from "@/config/brand";
import { CactusLogo } from "@/components/CactusLogo";
import GooeyNav, { type GooeyNavItem } from "@/components/GooeyNav";
import StaggeredMenu from "@/components/StaggeredMenu";
import { useLab, type LabSectionId } from "@/components/LabProvider";
import { soundEngine } from "@/lib/audio";

const GOOEY_ITEMS: GooeyNavItem[] = [
  { label: "Home", href: "#home" },
  { label: "Models", href: "#models" },
  { label: "Research", href: "#research" },
  { label: "About", href: "#about" },
  { label: "Join Us", href: "#join" },
];

const STAGGERED_ITEMS = [
  { label: "Home", link: "/#home", ariaLabel: "Go to Home" },
  { label: "Models", link: "/#models", ariaLabel: "Explore Vision Models" },
  { label: "Research", link: "/#research", ariaLabel: "Explore Living Research Exhibits" },
  { label: "About", link: "/#about", ariaLabel: "About CACTUS VISION" },
  { label: "Join Us", link: "/#join", ariaLabel: "Become a Contributor" },
  { label: "Docs", link: "/documentation", ariaLabel: "Read Technical Documentation" },
];

const STAGGERED_SOCIALS = [
  { label: "GitHub", link: BRAND.githubUrl },
  { label: "Email", link: `mailto:${BRAND.email}` },
];

function sectionToNavIndex(sec: LabSectionId): number {
  switch (sec) {
    case "home":
      return 0;
    case "sprout":
    case "argus":
      return 1;
    case "research":
      return 2;
    case "about":
    case "open-source":
      return 3;
    case "join":
      return 4;
    default:
      return 0;
  }
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { activeSection, scrolled, setNavGazeFromElement, scrollToSection, navigateWithTransition, setTerminalOpen } =
    useLab();
  const mobileMenuHostRef = useRef<HTMLDivElement>(null);

  const soundOn = useSyncExternalStore(
    (cb) => soundEngine.subscribe(cb),
    () => soundEngine.isEnabled(),
    () => false
  );

  const routeIndex =
    pathname === "/"
      ? sectionToNavIndex(activeSection)
      : pathname.startsWith("/models")
        ? 1
        : pathname.startsWith("/research") || pathname.startsWith("/documentation")
          ? 2
          : pathname.startsWith("/open-source")
            ? 3
            : pathname.startsWith("/join-us")
              ? 4
              : 0;

  const handleNavigation = useCallback(
    (_index: number, item: GooeyNavItem) => {
      soundEngine.playClick();
      const href = item.href || "#home";
      const targetId = href.replace(/^#/, "");

      if (pathname === "/") {
        scrollToSection(targetId);
        return;
      }

      router.push(`/${href}`);
    },
    [pathname, router, scrollToSection]
  );

  const handleMobileMenuClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest?.("a.sm-panel-item") as HTMLAnchorElement | null;
    if (!anchor) return;

    const href = anchor.getAttribute("href") || "";
    if (!href.startsWith("/")) return;

    e.preventDefault();
    soundEngine.playClick();

    const toggleBtn = mobileMenuHostRef.current?.querySelector<HTMLButtonElement>(".sm-toggle");
    if (toggleBtn && toggleBtn.getAttribute("aria-expanded") === "true") {
      toggleBtn.click();
    }

    if (href.startsWith("/#")) {
      const id = href.slice(2);
      if (pathname === "/") {
        window.setTimeout(() => scrollToSection(id), 180);
      } else {
        navigateWithTransition(href);
      }
    } else {
      navigateWithTransition(href);
    }
  };

  return (
    <header
      id="site-header"
      className={`sticky top-0 left-0 right-0 z-[500] transition-all duration-300 border-b backdrop-blur-xl ${
        scrolled
          ? "border-white/[0.12] bg-[#030303]/85 shadow-[inset_0_1px_0_rgba(245,245,245,0.12),0_16px_40px_rgba(0,0,0,0.8)]"
          : "border-white/[0.08] bg-[#030303]/68 shadow-[inset_0_1px_0_rgba(245,245,245,0.08)]"
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1440px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-8 lg:px-12 transition-all duration-300 ${
          scrolled ? "h-14 sm:h-[60px]" : "h-16 sm:h-[72px]"
        }`}
      >
        {/* Left: Official pixel cactus logo + CACTUS VISION wordmark */}
        <Link
          href="/"
          onClick={(e) => {
            soundEngine.playClick();
            if (pathname === "/") {
              e.preventDefault();
              scrollToSection("home");
            }
          }}
          onMouseEnter={(e) => {
            soundEngine.playHover();
            setNavGazeFromElement(e.currentTarget);
          }}
          onMouseLeave={() => setNavGazeFromElement(null)}
          className="cursor-target group inline-flex items-center gap-2 sm:gap-3 py-1 shrink-0 min-w-0"
          data-cursor-label="HOME"
          aria-label="CACTUS VISION Home"
        >
          <span
            className={`inline-flex shrink-0 items-center justify-center border border-white/[0.14] bg-[#090909] transition-all duration-300 group-hover:border-[#B6FF35] ${
              scrolled ? "h-8 w-8 sm:h-9 sm:w-9" : "h-9 w-9 sm:h-10 sm:w-10"
            }`}
          >
            <CactusLogo size={scrolled ? 22 : 26} withFrame={true} decorative />
          </span>
          <span className="flex flex-col leading-none min-w-0">
            <span className="font-display text-xs min-[360px]:text-sm sm:text-base font-semibold tracking-[0.1em] sm:tracking-[0.12em] text-[#F5F5F5] whitespace-nowrap">
              {BRAND.name}
            </span>
            <span
              className={`hidden min-[400px]:block mt-0.5 font-tech text-[9px] tracking-[0.18em] text-[#858585] uppercase whitespace-nowrap transition-opacity duration-200 ${
                scrolled ? "opacity-75" : "opacity-100"
              }`}
            >
              OBSIDIAN LAB
            </span>
          </span>
        </Link>

        {/* Centre: Floating Titanium GooeyNav (Desktop) */}
        <div
          className="hidden lg:flex items-center justify-center"
          onMouseMove={(e) => {
            const target = (e.target as HTMLElement)?.closest?.("a");
            if (target) setNavGazeFromElement(target as HTMLElement);
          }}
          onMouseLeave={() => setNavGazeFromElement(null)}
        >
          <GooeyNav
            items={GOOEY_ITEMS}
            initialActiveIndex={0}
            activeIndex={routeIndex}
            theme="dark"
            size="md"
            frame={true}
            particleCount={15}
            spread={56}
            animationTime={600}
            timeVariance={300}
            gooeyness={0.5}
            wobble={0.5}
            hoverEffect={true}
            color="#f5f5f5"
            activeTextColor="#030303"
            className="cactus-gooey-nav"
            onChange={handleNavigation}
          />
        </div>

        {/* Right: Sound control + GitHub + Mobile StaggeredMenu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link className="phone-action" href="/documentation" aria-label="Documentation">
            <BookOpen size={18} />
          </Link>
          <button type="button" className="phone-action" aria-label="Open terminal" onClick={() => setTerminalOpen(true)}>
            <Terminal size={18} />
          </button>
          <button
            type="button"
            onClick={() => soundEngine.toggle()}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Mute interface sound effects" : "Enable interface sound effects"}
            className="hidden sm:inline-flex items-center justify-center border border-white/[0.12] bg-[#090909]/90 h-10 w-10 text-[#858585] hover:text-[#F5F5F5] hover:border-[#B6FF35]/60 transition-colors"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-[#B6FF35]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <a
            href={BRAND.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="CACTUS VISION GitHub repository"
            data-cursor-label="GITHUB"
            onMouseEnter={(e) => setNavGazeFromElement(e.currentTarget)}
            onMouseLeave={() => setNavGazeFromElement(null)}
            className="cursor-target inline-flex items-center justify-center border border-white/[0.12] bg-[#090909]/90 h-10 w-10 text-[#F5F5F5] hover:border-[#B6FF35] transition-colors shrink-0"
          >
            <Github className="h-4 w-4" />
          </a>

          {/* React Bits StaggeredMenu for Mobile (< lg) */}
          <div
            ref={mobileMenuHostRef}
            onClickCapture={handleMobileMenuClickCapture}
            className="hidden sm:block lg:hidden shrink-0"
          >
            <StaggeredMenu
              position="right"
              colors={["#090909", "#141414", "#B6FF35"]}
              items={STAGGERED_ITEMS}
              socialItems={STAGGERED_SOCIALS}
              displaySocials={true}
              displayItemNumbering={true}
              logoUrl="/logo-badge.svg"
              menuButtonColor="#F5F5F5"
              openMenuButtonColor="#B6FF35"
              accentColor="#B6FF35"
              changeMenuColorOnOpen={true}
              isFixed={false}
              closeOnClickAway={true}
              className="cactus-staggered-menu"
            />
          </div>
        </div>
      </div>
      <nav className="phone-nav" aria-label="Mobile sections">
        {GOOEY_ITEMS.map((item, index) => (
          <Link key={item.href} href={`/${item.href}`}
            aria-current={index === routeIndex ? "location" : undefined}
            onClick={(event) => {
              if (pathname !== "/" || event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              handleNavigation(index, item);
            }}>
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
