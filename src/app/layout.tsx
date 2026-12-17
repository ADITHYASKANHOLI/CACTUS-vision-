import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./mobile.css";
import "./flow.css";
import { BRAND } from "@/config/brand";
import { LabProvider } from "@/components/LabProvider";
import { LabBackground } from "@/components/LabBackground";
import TargetCursor from "@/components/TargetCursor";
import { BootSequence } from "@/components/BootSequence";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { InteractiveTerminal } from "@/components/InteractiveTerminal";
import { MatrixRainOverlay } from "@/components/MatrixRainOverlay";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CACTUS VISION — Intelligence at the Edge.",
    template: "%s | CACTUS VISION",
  },
  description:
    "Independent open-source research and engineering laboratory building computer vision, Edge AI, and TinyML systems for resource-constrained hardware.",
  keywords: [
    "CACTUS VISION",
    "Edge AI",
    "Embedded Computer Vision",
    "ESP32-S3",
    "TinyML",
    "Open Source AI",
    "Sprout",
    "Argus",
    "ASCII Engine",
  ],
  authors: [{ name: "CACTUS VISION", url: BRAND.githubUrl }],
  creator: "CACTUS VISION",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "CACTUS VISION",
    title: "CACTUS VISION — Intelligence at the Edge.",
    description:
      "Making machines see more with less. Open-source embedded computer vision and Edge AI research.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CACTUS VISION — Intelligence at the Edge.",
    description:
      "Independent open-source lab exploring visual intelligence on compact, low-power hardware.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.png", type: "image/png", sizes: "256x256" },
      { url: "/logo-badge.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-lab-theme="obsidian"
      suppressHydrationWarning
      className={`${geistSans.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#030303] text-[#F5F5F5] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <LabProvider>
          <LabBackground />
          <TargetCursor
            targetSelector=".cursor-target, .gooey-nav__link"
            cursorColor="#f5f5f5"
            cursorColorOnTarget="#b6ff35"
            hideDefaultCursor={false}
            spinDuration={3}
            hoverDuration={0.22}
            size={32}
            cornerSize={10}
            thickness={2}
            padding={6}
            dotSize={3}
            blendMode="normal"
            showLabel={false}
            clickEffect={true}
          />
          <BootSequence />
          <Navbar />

          <main id="main-content" className="relative z-10 min-h-screen">
            {children}
          </main>

          <Footer />
          <InteractiveTerminal />
          <MatrixRainOverlay />
        </LabProvider>
      </body>
    </html>
  );
}
