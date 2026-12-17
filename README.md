# CACTUS VISION

**Intelligence at the Edge.**  
*Making machines see more with less.*

Official web laboratory and open-source research portal for **CACTUS VISION**, an independent open-source initiative exploring computer vision, Edge AI, TinyML, and resource-efficient machine learning on compact hardware.

- **Website source:** https://github.com/ADITHYASKANHOLI/CACTUS-vision-
- **Firmware:** https://github.com/CACTUSvision/CACTUS-VISION
- **Contact:** cactusvisionofficial@gmail.com

---

## Mobile preview

Run `npm ci` and `npm run dev`, then open `/phone-preview.html` on the local server to test the ASCII eye and mobile navigation at 320, 390 or 430 pixels.

## Core Architecture & Features

- **The Living ASCII Eye (`src/lib/ascii-eye-engine.ts`, `src/components/AsciiEyeHero.tsx`, `src/components/HeroToModelsBridge.tsx`):**
  - Procedural Canvas 2D renderer using luminance ramp `. : ; + = * # % & $ @ 8 0` with physical upper/lower eyelid occlusion, eyelashes, sclera curvature, nasal tear duct, iris radial fibers, specular highlights, and dynamic cactus-green reflections.
  - Explicit animation state machine (`SLEEPING`, `AWAKENING`, `IDLE`, `TRACKING`, `FOCUSING`, `BLINKING`, `LOOKING_AROUND`, `CLOSING`), green ASCII ripples on pupil hover, click scatter/reconstruct burst, 15s inactivity drowsiness + wake on activity, terminal `wake`/`sleep` control, and reversible GSAP ScrollTrigger + Lenis Hero-to-Models particle bridge.
- **Modular Model Showcase (`src/config/models.ts`, `src/components/ModelShowcase.tsx`, `src/components/SproutPipelineVisualizer.tsx`):**
  - **MODEL 001 — SPROUT:** Full-width showcase with prominent verified metrics (`3.11 MB` firmware, `1.18 MB` BF16 projection, `768` outputs, `160 × 120` resolution, `ESP32-S3`), `PixelTransition` mascot ↔ architecture view, animated `SproutMascot` (idle float, ground shadow, wave, pixel reconstruction), expandable `[ OVERVIEW ]`, `[ ARCHITECTURE ]` (Flash vs PSRAM visualizer + illustrative 5-stage local sample pipeline demo), `[ SPECIFICATIONS ]`, `[ RELEASES ]`, and `[ INSTALLATION ]` tabs.
  - **MODEL 002 — ARGUS:** Monochromatic concept showcase with silver ASCII particles, pointer depth parallax, slowly illuminating Panoptes eye, and visible-light ↔ thermal landscape transition.
- **Dynamic GitHub Release Centre (`src/lib/github.ts`, `src/components/ReleaseTimeline.tsx`, `src/components/OpenSourceSection.tsx`):**
  - Live REST + resilient Atom release integration exposing `v1.2`, `v1.1`, and `v1.0`, distinguishing flashable firmware binaries from source-only releases, interactive timeline, manual refresh, and honest stale/unavailable fallback (never substituting `0`).
- **Living Research Exhibits & Technology Role Inspector (`src/components/ResearchExhibits.tsx`, `src/components/TechStackSection.tsx`):**
  - Interactive exhibits for Edge AI (ASCII neural signal net), Embedded Vision (resolution slider), TinyML (BF16 compression), and Resource-Efficient Computing (Flash vs PSRAM budget), plus `LogoLoop` hover/focus role inspector and Replayable About Logo Reconstruction (`AboutSection.tsx`).
- **3-Stage Contributor Intake & Command Palette (`src/components/JoinTeamSection.tsx`, `src/components/InteractiveTerminal.tsx`, `src/components/Navbar.tsx`):**
  - 3-stage interactive intake wizard with `sessionStorage` draft persistence, waving `SproutMascot` confirmation, single floating terminal launcher (`Ctrl+K` / `Cmd+K`, auto-retracting on form focus) supporting `releases`, `latest`, `download`, `wake`, `sleep`, and React Bits `StaggeredMenu` for mobile navigation.

---

## Tech Stack

- **Framework:** Next.js (App Router) + React 19 + TypeScript
- **Typography & Tokens:** `Geist`, `Space Grotesk`, `JetBrains Mono` · 85/12/3 palette (`#050505`, `#101010`, `#242424`, `#F5F5F5`, `#888888`, `#A3FF12`)
- **UI & Motion:** React Bits (`SpecularButton`, `GooeyNav`, `DecryptedText`, `ScrollReveal`, `CountUp`, `PixelTransition`, `SpotlightCard`, `LogoLoop`, `StaggeredMenu`, `TargetCursor`), GSAP (`ScrollTrigger`), Lenis smooth scroll, and Canvas 2D ASCII rendering
- **Backend & Validation:** Next.js Route Handlers + Zod + `@supabase/supabase-js`

---

## Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Populate `.env.local` as needed:

- `NEXT_PUBLIC_SITE_URL`: Base URL (e.g., `http://localhost:3000`)
- `GITHUB_TOKEN`: Optional GitHub PAT to raise REST API rate limits from 60/hr to 5000/hr
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Supabase project credentials

> **Note:** During local development without Supabase credentials, `/api/apply` writes validated applications to `data/applications.local.json` (gitignored) so the recruitment flow works immediately out of the box.

### 3. Initialize Supabase Database (Production / Cloud)

Run [`supabase/schema.sql`](./supabase/schema.sql) inside your Supabase SQL Editor. It creates `public.contributor_applications` with constraints, indexes, and strict Row-Level Security (`anon` can `INSERT` with `status = 'received'`, public `SELECT`/`UPDATE`/`DELETE` are denied).

### 4. Start Dev Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Production Build & Verification

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the project into [Vercel](https://vercel.com) (Framework Preset: **Next.js**).
3. Configure Environment Variables in **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SITE_URL` (your production domain, e.g. `https://cactusvision.org`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GITHUB_TOKEN` (recommended)
4. Deploy. All App Router pages, dynamic OG image (`/opengraph-image`), `/api/github`, and `/api/apply` run natively on Vercel.
