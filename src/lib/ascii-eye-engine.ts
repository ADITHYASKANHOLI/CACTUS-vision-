export type EyeBehaviorState =
  | "SLEEPING"
  | "AWAKENING"
  | "IDLE"
  | "TRACKING"
  | "FOCUSING"
  | "BLINKING"
  | "LOOKING_AROUND"
  | "CLOSING";

export interface EyeMetrics {
  fps: number;
  cursorX: number;
  cursorY: number;
  cols: number;
  rows: number;
  pupilRatio: number;
  openness: number;
  state: EyeBehaviorState;
}

export interface EyeExternalState {
  pointerX: number; // normalized -1..1 in viewport
  pointerY: number; // normalized -1..1 in viewport
  localPointerX: number | null;
  localPointerY: number | null;
  pointerInWindow: boolean;
  lastPointerActiveMs: number;
  navTargetX: number | null;
  navTargetY: number | null;
  scrollClosure: number; // 0..0.72
  scrollDisperse: number; // 0..1
  bootOpen: number; // 0..1
  convergeProgress: number; // 0..1
  forcedSleep: boolean;
  theme: "obsidian" | "green" | "monochrome";
  reducedMotion: boolean;
}

const RAMP_CHARS = [".", ":", ";", "+", "=", "*", "#", "%", "&", "$", "@", "8", "0"];
const RIPPLE_CHARS = ["0", "8", "@", "$", "&", "%", "#", "*", "+", ";", ":"];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

interface GreenRipple {
  x: number;
  y: number;
  startMs: number;
  maxRadius: number;
  strength: number;
}

export class AsciiEyeEngine {
  private cols = 0;
  private rows = 0;
  private cellW = 8.4;
  private cellH = 12.6;
  private dpr = 1;
  private width = 0;
  private height = 0;

  private behaviorState: EyeBehaviorState = "SLEEPING";
  private wakeFactor = 1.0;

  // Gaze kinematics
  private gazeX = 0;
  private gazeY = 0;
  private velX = 0;
  private velY = 0;
  private saccadeX = 0;
  private saccadeY = 0;
  private nextSaccadeMs = 0;

  private idleTargetX = 0;
  private idleTargetY = 0;
  private nextIdleLookMs = 0;
  private isLookingAround = false;

  // Pupil dilation & gradual focus response
  private pupilRatio = 0.4;
  private pupilVel = 0;
  private focusLevel = 0;
  private lastPupilRippleMs = 0;

  // Blinking state machine
  private blinkPhase: "open" | "closing" | "opening" = "open";
  private blinkProgress = 0;
  private nextBlinkMs = 0;
  private doubleBlinkPending = false;
  private isQuickClickBlink = false;

  // < 1.5s (1150ms) Cinematic pupil-click sequence: contract -> green ripple -> scatter -> reconstruct
  private sequenceStartMs = -10000;
  private ripples: GreenRipple[] = [];

  // Adaptive quality tracking
  private resolutionScale = 1.0;
  private slowFrames = 0;
  private fastFrames = 0;
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private lastFrameMs = 0;
  private lastMetricPublishMs = 0;
  private scatterSeed = 0;

  constructor(private onBlinkSound?: () => void) {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    this.nextBlinkMs = now + 3200 + Math.random() * 3500;
    this.nextSaccadeMs = now + 900 + Math.random() * 1400;
    this.nextIdleLookMs = now + 2600;
    this.scatterSeed = Math.random() * 1000;
  }

  resize(cssWidth: number, cssHeight: number, isMobile: boolean) {
    this.width = Math.max(240, cssWidth);
    this.height = Math.max(120, cssHeight);
    this.dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    const targetCellW = isMobile
      ? clamp(this.width / 66, 4.9, 6.2)
      : clamp(this.width / 132, 6.4, 9.0);
    const maxCellWForHeight = this.height / (24 * 1.48);
    const baseCellW = Math.min(targetCellW, Math.max(4.5, maxCellWForHeight));

    this.cellW = baseCellW * this.resolutionScale;
    this.cellH = this.cellW * 1.48;
    this.cols = Math.max(42, Math.floor(this.width / this.cellW));
    this.rows = Math.max(20, Math.floor(this.height / this.cellH));
  }

  triggerClick(normX: number, normY: number, nowMs: number) {
    this.sequenceStartMs = nowMs;
    this.ripples.push({
      x: normX,
      y: normY,
      startMs: nowMs + 90,
      maxRadius: 2.1,
      strength: 1.0,
    });
    if (this.ripples.length > 6) this.ripples.shift();

    if (this.blinkPhase === "open") {
      this.blinkPhase = "closing";
      this.isQuickClickBlink = true;
      this.doubleBlinkPending = false;
      this.onBlinkSound?.();
    }
  }

  triggerBlinkNow() {
    if (this.blinkPhase === "open") {
      this.blinkPhase = "closing";
      this.isQuickClickBlink = false;
      this.onBlinkSound?.();
    }
  }

  triggerFocusPulse(nowMs: number) {
    this.ripples.push({
      x: this.gazeX / 1.4,
      y: this.gazeY,
      startMs: nowMs,
      maxRadius: 1.6,
      strength: 0.9,
    });
  }

  stepAndRender(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    nowMs: number,
    ext: EyeExternalState,
    onMetrics?: (metrics: EyeMetrics) => void
  ) {
    if (!this.width || !this.height) return;

    const targetW = Math.round(this.width * this.dpr);
    const targetH = Math.round(this.height * this.dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const dt = this.lastFrameMs > 0 ? clamp((nowMs - this.lastFrameMs) / 1000, 0.004, 0.08) : 0.016;
    this.lastFrameMs = nowMs;

    // Adaptive FPS governor
    if (!ext.reducedMotion) {
      const instFps = 1 / dt;
      this.fpsSamples.push(instFps);
      if (this.fpsSamples.length > 24) this.fpsSamples.shift();
      const avgFps = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
      this.currentFps = Math.round(clamp(avgFps, 1, 144));

      if (dt > 0.029) {
        this.slowFrames++;
        this.fastFrames = 0;
        if (this.slowFrames > 18 && this.resolutionScale < 1.38) {
          this.resolutionScale = Math.min(1.4, this.resolutionScale + 0.14);
          this.resize(this.width, this.height, this.width < 640);
          this.slowFrames = 0;
        }
      } else if (dt < 0.019) {
        this.fastFrames++;
        this.slowFrames = 0;
        if (this.fastFrames > 90 && this.resolutionScale > 1.0) {
          this.resolutionScale = Math.max(1.0, this.resolutionScale - 0.1);
          this.resize(this.width, this.height, this.width < 640);
          this.fastFrames = 0;
        }
      }
    } else {
      this.currentFps = 60;
    }

    const inactiveMs = nowMs - ext.lastPointerActiveMs;
    const isAutonomousLook = inactiveMs > 2800 && inactiveMs < 15000;
    const isSleepRelaxed = ext.forcedSleep || (!ext.reducedMotion && inactiveMs >= 15000);

    const targetWake = ext.forcedSleep ? 0.02 : isSleepRelaxed ? 0.76 : 1.0;
    this.wakeFactor = lerp(
      this.wakeFactor,
      targetWake,
      1 - Math.exp(-dt * (targetWake < this.wakeFactor ? 1.8 : 6.0))
    );

    // 1. Blink state machine
    if (!ext.reducedMotion && ext.bootOpen > 0.45 && this.wakeFactor > 0.2) {
      if (this.blinkPhase === "open" && nowMs >= this.nextBlinkMs) {
        this.blinkPhase = "closing";
        this.isQuickClickBlink = false;
        this.doubleBlinkPending = Math.random() < 0.25;
        this.onBlinkSound?.();
      } else if (this.blinkPhase === "closing") {
        const speed = this.isQuickClickBlink ? 14 : 8.8;
        this.blinkProgress += dt * speed;
        if (this.blinkProgress >= 1) {
          this.blinkProgress = 1;
          this.blinkPhase = "opening";
        }
      } else if (this.blinkPhase === "opening") {
        const speed = this.isQuickClickBlink ? 10 : 5.8;
        this.blinkProgress -= dt * speed;
        if (this.blinkProgress <= 0) {
          this.blinkProgress = 0;
          this.blinkPhase = "open";
          this.isQuickClickBlink = false;
          if (this.doubleBlinkPending) {
            this.doubleBlinkPending = false;
            this.nextBlinkMs = nowMs + 145;
          } else {
            this.nextBlinkMs = nowMs + 3200 + Math.random() * 5200;
          }
        }
      }
    } else {
      this.blinkProgress = 0;
      this.blinkPhase = "open";
    }

    // 2. Micro-saccades & idle gaze wandering
    if (!ext.reducedMotion) {
      if (nowMs >= this.nextSaccadeMs) {
        const mag = isSleepRelaxed ? 0.008 : isAutonomousLook ? 0.036 : 0.017;
        this.saccadeX = (Math.random() - 0.5) * mag;
        this.saccadeY = (Math.random() - 0.5) * mag * 0.72;
        this.nextSaccadeMs = nowMs + 750 + Math.random() * 1600;
      } else {
        this.saccadeX *= Math.pow(0.08, dt);
        this.saccadeY *= Math.pow(0.08, dt);
      }

      if (isAutonomousLook && ext.pointerInWindow && ext.navTargetX === null) {
        this.isLookingAround = true;
        if (nowMs >= this.nextIdleLookMs) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.14 + Math.random() * 0.25;
          this.idleTargetX = Math.cos(angle) * radius;
          this.idleTargetY = Math.sin(angle) * radius * 0.55;
          this.nextIdleLookMs = nowMs + 2000 + Math.random() * 2400;
        }
      } else {
        this.isLookingAround = false;
      }
    }

    // 3. Gaze & Approach Focus Kinematics
    let targetX = 0;
    let targetY = 0;
    let pointerDist = 1.0;

    if (isSleepRelaxed) {
      targetX = 0;
      targetY = 0.06;
      pointerDist = 1.15;
    } else if (ext.navTargetX !== null && ext.navTargetY !== null) {
      targetX = ext.navTargetX * 0.34;
      targetY = ext.navTargetY * 0.22;
      pointerDist = Math.hypot(ext.navTargetX, ext.navTargetY);
    } else if (!ext.pointerInWindow) {
      targetX = 0;
      targetY = 0;
      pointerDist = 1.1;
    } else if (this.isLookingAround) {
      targetX = this.idleTargetX;
      targetY = this.idleTargetY;
      pointerDist = 0.7;
    } else {
      targetX = ext.pointerX * 0.34;
      targetY = ext.pointerY * 0.2;
      pointerDist = Math.hypot(ext.pointerX, ext.pointerY);
    }

    if (ext.reducedMotion) {
      this.gazeX = 0;
      this.gazeY = 0;
      this.pupilRatio = 0.4;
    } else {
      const stiffness = ext.pointerInWindow && !isSleepRelaxed ? 58 : 18;
      const damping = 11.5;
      const ax = (targetX + this.saccadeX - this.gazeX) * stiffness - this.velX * damping;
      const ay = (targetY + this.saccadeY - this.gazeY) * stiffness - this.velY * damping;
      this.velX += ax * dt;
      this.velY += ay * dt;
      this.gazeX += this.velX * dt;
      this.gazeY += this.velY * dt;

      const maxX = 0.31;
      const maxY = 0.17;
      const ell = (this.gazeX / maxX) ** 2 + (this.gazeY / maxY) ** 2;
      if (ell > 1) {
        const inv = 1 / Math.sqrt(ell);
        this.gazeX *= inv;
        this.gazeY *= inv;
      }
    }

    // Use the actual glyph grid so the pupil stays circular on wide screens.
    const gridW = this.cols * this.cellW;
    const gridH = this.rows * this.cellH;
    const irisAspectX = gridW / gridH;
    const irisRadius = 0.4;
    const irisCx = this.gazeX * irisAspectX / clamp(irisAspectX * 0.625, 1.05, 1.54);
    const irisCy = this.gazeY - 0.012;

    let cursorInsidePupil = false;
    if (ext.localPointerX !== null && ext.localPointerY !== null && this.wakeFactor > 0.5) {
      const localAx = ext.localPointerX * irisAspectX;
      const localAy = ext.localPointerY;
      const distFromPupil = Math.hypot(localAx - irisCx, localAy - irisCy);
      if (distFromPupil < irisRadius * Math.max(0.28, this.pupilRatio) * 1.2) {
        cursorInsidePupil = true;
      }
    }

    // Gradual focus escalation on cursor approach + relaxation on departure
    const targetFocus =
      !ext.pointerInWindow || isSleepRelaxed ? 0 : clamp(1 - pointerDist / 0.95, 0, 1);
    this.focusLevel = lerp(this.focusLevel, targetFocus, 1 - Math.exp(-dt * 4.2));

    // < 1.5s Cinematic Click Sequence Phases (1150ms total):
    // 0..240ms: sharp pupil contraction (0.14)
    // 240..580ms: brief scatter explosion
    // 580..1150ms: elastic reconstruction -> normal tracking
    const seqElapsed = nowMs - this.sequenceStartMs;
    const inSequence = !ext.reducedMotion && seqElapsed >= 0 && seqElapsed < 1150;
    const contractOverride = inSequence && seqElapsed < 280 ? 0.13 : null;

    const scatterAmt =
      !inSequence
        ? 0
        : seqElapsed < 200
          ? 0
          : seqElapsed < 500
            ? Math.sin(((seqElapsed - 200) / 300) * (Math.PI / 2))
            : Math.pow(1 - (seqElapsed - 500) / 650, 2.2);

    const baseTargetPupil =
      contractOverride !== null
        ? contractOverride
        : cursorInsidePupil
          ? 0.54
          : lerp(0.4, 0.49, this.focusLevel);
    const scrollExpandedPupil = clamp(baseTargetPupil + ext.scrollDisperse * 0.52, 0.13, 0.94);

    if (!ext.reducedMotion) {
      const pStiff = contractOverride !== null ? 95 : 40;
      const pDamp = 9.5;
      const pAccel = (scrollExpandedPupil - this.pupilRatio) * pStiff - this.pupilVel * pDamp;
      this.pupilVel += pAccel * dt;
      this.pupilRatio = clamp(this.pupilRatio + this.pupilVel * dt, 0.13, 0.94);
    } else {
      this.pupilRatio = scrollExpandedPupil;
    }

    if (!ext.reducedMotion && cursorInsidePupil && nowMs - this.lastPupilRippleMs > 460) {
      this.lastPupilRippleMs = nowMs;
      this.ripples.push({
        x: irisCx / irisAspectX,
        y: irisCy,
        startMs: nowMs,
        maxRadius: 1.25,
        strength: 0.72,
      });
      if (this.ripples.length > 6) this.ripples.shift();
    }

    this.ripples = this.ripples.filter((r) => nowMs - r.startMs < 980);

    const blinkFactor = 1 - Math.pow(this.blinkProgress, 0.85);
    const openness = clamp(ext.bootOpen * this.wakeFactor * blinkFactor * (1 - ext.scrollClosure), 0, 1);

    if (ext.forcedSleep || (this.wakeFactor < 0.12 && ext.bootOpen < 0.1)) {
      this.behaviorState = "SLEEPING";
    } else if (ext.bootOpen < 0.95 || (this.wakeFactor > targetWake && Math.abs(this.wakeFactor - 1) > 0.08 && !isSleepRelaxed)) {
      this.behaviorState = "AWAKENING";
    } else if (this.blinkPhase !== "open") {
      this.behaviorState = "BLINKING";
    } else if (isSleepRelaxed && this.wakeFactor > 0.38) {
      this.behaviorState = "CLOSING";
    } else if (isSleepRelaxed) {
      this.behaviorState = "SLEEPING";
    } else if (cursorInsidePupil || this.focusLevel > 0.65) {
      this.behaviorState = "FOCUSING";
    } else if (this.isLookingAround) {
      this.behaviorState = "LOOKING_AROUND";
    } else if (ext.pointerInWindow && inactiveMs < 2400) {
      this.behaviorState = "TRACKING";
    } else {
      this.behaviorState = "IDLE";
    }

    // Obsidian Render
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    const fontPx = Math.max(8, Math.round(this.cellH * 0.84));
    ctx.font = `500 ${fontPx}px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const accentColor =
      ext.theme === "monochrome" ? "#F5F5F5" : ext.theme === "green" ? "#A3FF12" : "#B6FF35";
    const secondaryGreen = ext.theme === "monochrome" ? "#D4D4D4" : "#4ADE80";
    const pupilR = irisRadius * this.pupilRatio;

    // Keep the rim at least one glyph thick, including on coarse phone grids.
    const rimWidth = 2.25 / this.rows;
    const glintCol = Math.floor((1 + (irisCx - pupilR * 0.36) / irisAspectX) * this.cols / 2);
    const glintRow = Math.floor((1 + irisCy - pupilR * 0.32) * this.rows / 2);
    const converge = clamp(ext.convergeProgress, 0, 1);
    const disperse = clamp(ext.scrollDisperse, 0, 1);
    const timeSec = nowMs * 0.001;

    for (let r = 0; r < this.rows; r++) {
      const ny = ((r + 0.5) / this.rows) * 2 - 1;
      for (let c = 0; c < this.cols; c++) {
        const nx = ((c + 0.5) / this.cols) * 2 - 1;
        const ax = nx * irisAspectX;
        const ay = ny;

        const absX = Math.abs(nx);
        if (absX > 0.96) continue;

        // Sweeping anatomical almond curvature
        const arch = Math.max(0, 1 - Math.pow(absX / 0.95, 1.8));
        const nasalTilt = nx * 0.042;
        const yUpperOpen = -0.65 * arch + nasalTilt - 0.02;
        const yLowerOpen = 0.51 * arch + nasalTilt * 0.4 + 0.01;
        const yCrease = 0.08 * arch + nasalTilt * 0.5;

        const yUpper = lerp(yCrease, yUpperOpen, openness);
        const yLower = lerp(yCrease, yLowerOpen, openness);

        const upperDist = ny - yUpper;
        const lowerDist = yLower - ny;

        let char = "";
        let color = "#F5F5F5";
        let alpha = 0;

        let rippleBoost = 0;
        let rippleShift = 0;
        for (let k = 0; k < this.ripples.length; k++) {
          const rip = this.ripples[k];
          const age = (nowMs - rip.startMs) / 980;
          if (age < 0) continue;
          const distR = Math.hypot(nx - rip.x, (ny - rip.y) * 0.72);
          const waveRadius = age * rip.maxRadius;
          const band = Math.exp(-Math.pow((distR - waveRadius) / 0.095, 2));
          if (band > 0.08) {
            rippleBoost = Math.max(rippleBoost, band * (1 - age) * rip.strength);
            rippleShift += Math.sin((distR - waveRadius) * 28) * band;
          }
        }

        const creaseBand = 0.046;
        if (openness < 0.05) {
          const seamDist = Math.abs(ny - yCrease);
          if (seamDist < 0.045) {
            char = absX > 0.72 ? "-" : seamDist < 0.02 ? "=" : "_";
            color = "#F5F5F5";
            alpha = 0.92 * arch + 0.2;
          } else if (ny > yCrease && ny < yCrease + 0.15 && absX < 0.85) {
            const lashPhase = nx * 19 + Math.sin(nx * 9) * 0.4;
            if (Math.abs(lashPhase - Math.round(lashPhase)) < 0.25) {
              char = nx < -0.15 ? "/" : nx > 0.15 ? "\\" : "|";
              color = "#858585";
              alpha = 0.52 * (1 - (ny - yCrease) / 0.15);
            }
          } else if (ny < yCrease && ny > yCrease - 0.34 && absX < 0.86) {
            const dome = 1 - (yCrease - ny) / 0.34;
            if (dome > 0.52 || hash2(c, r) < dome * 0.75) {
              char = dome > 0.72 ? ";" : dome > 0.5 ? ":" : ".";
              color = "#525252";
              alpha = dome * 0.45;
            }
          }
        } else if (upperDist <= 0 && upperDist > -0.38 && absX < 0.93) {
          const distFromRim = -upperDist;
          if (distFromRim < creaseBand) {
            char = absX > 0.74 ? "-" : distFromRim < 0.022 ? "@" : "#";
            color = "#F5F5F5";
            alpha = 0.96;
          } else if (distFromRim < 0.26 && absX < 0.86) {
            const lashFreq = nx * 24;
            const lashLine = Math.abs(lashFreq - Math.round(lashFreq));
            const lashReach = 0.08 + 0.14 * arch * (0.7 + 0.3 * Math.sin(nx * 19));
            if (distFromRim < lashReach && lashLine < 0.22) {
              char = nx < -0.16 ? "/" : nx > 0.16 ? "\\" : "|";
              color = distFromRim < 0.12 ? "#D4D4D4" : "#525252";
              alpha = clamp(1 - distFromRim / lashReach, 0.16, 0.9);
            } else if (Math.abs(distFromRim - (0.14 + 0.06 * openness)) < 0.028 && absX < 0.78) {
              char = absX > 0.52 ? "." : "-";
              color = "#525252";
              alpha = 0.5;
            }
          } else if (Math.abs(distFromRim - (0.20 + 0.06 * openness)) < 0.026 && absX < 0.74) {
            char = ";";
            color = "#454545";
            alpha = 0.38;
          }
        } else if (lowerDist <= 0 && lowerDist > -0.22 && absX < 0.9) {
          const distFromRim = -lowerDist;
          if (distFromRim < 0.044) {
            char = distFromRim < 0.022 ? "=" : "-";
            color = "#D4D4D4";
            alpha = 0.8 * arch + 0.14;
          } else if (distFromRim < 0.12 && absX < 0.78) {
            const tick = Math.abs(nx * 17 - Math.round(nx * 17));
            if (tick < 0.2) {
              char = ":";
              color = "#525252";
              alpha = 0.36;
            }
          }
        } else if (upperDist > 0 && lowerDist > 0) {
          const dx = ax - irisCx;
          const dy = ay - irisCy;
          const distIris = Math.hypot(dx, dy);
          const lidShadow = clamp(upperDist / 0.16, 0.26, 1.0);
          const lowerShadow = clamp(lowerDist / 0.12, 0.5, 1.0);

          if (distIris < pupilR) {
            if (c !== glintCol || r !== glintRow) continue;
            char = "*";
            color = "#FFFFFF";
            alpha = 1;
            rippleBoost = 0;
          } else if (distIris < pupilR + rimWidth) {
            char = distIris < pupilR + rimWidth * 0.63 ? "@" : "#";
            color = accentColor;
            alpha = 1;
            rippleBoost = 0;
          } else if (distIris < irisRadius) {
            // Radial iris fibres + subtle green ring deep inside the iris
            const normR = (distIris - pupilR) / Math.max(0.01, irisRadius - pupilR);
            const angle = Math.atan2(dy, dx);
            const fiber1 = Math.sin(angle * 32 + Math.sin(normR * 5.6) * 1.4);
            const fiber2 = Math.cos(angle * 58 - normR * 8.0);
            const fiber = fiber1 * 0.56 + fiber2 * 0.44;
            const innerGreenRing = Math.exp(-Math.pow((normR - 0.18) / 0.09, 2));
            const collarette = Math.exp(-Math.pow((normR - 0.34) / 0.11, 2));
            const limbal = normR > 0.84 ? (normR - 0.84) / 0.16 : 0;

            const catch1 = Math.hypot(dx + 0.095, dy + 0.085);
            if (catch1 < 0.056) {
              char = catch1 < 0.032 ? "$" : "*";
              color = "#F5F5F5";
              alpha = 0.98;
            } else {
              const greenPulse = 0.72 + 0.28 * Math.sin(timeSec * 1.8 + angle * 2);
              const fiberDensity = clamp(
                (0.54 + 0.46 * fiber + collarette * 0.35 - limbal * 0.26) * lidShadow * lowerShadow,
                0.08,
                1.0
              );

              if (innerGreenRing > 0.56 && (fiber > -0.15 || cursorInsidePupil)) {
                // Subtle green inner iris ring
                char = fiber > 0.25 ? "8" : "%";
                color = accentColor;
                alpha = clamp(0.76 * innerGreenRing * lidShadow * greenPulse, 0.3, 0.96);
              } else if (limbal > 0.35) {
                char = limbal > 0.72 ? "0" : "@";
                color = "#858585";
                alpha = clamp((0.68 + limbal * 0.3) * lidShadow, 0.3, 0.94);
              } else if (collarette > 0.55 && fiber > 0.12) {
                char = fiber > 0.38 ? "&" : "%";
                color = "#F5F5F5";
                alpha = clamp(0.84 * lidShadow, 0.38, 0.96);
              } else {
                const absCos = Math.abs(Math.cos(angle));
                const absSin = Math.abs(Math.sin(angle));
                if (fiber > 0.32) {
                  if (absCos > 0.82) char = "-";
                  else if (absSin > 0.82) char = "|";
                  else char = Math.cos(angle) * Math.sin(angle) > 0 ? "\\" : "/";
                } else if (fiber > -0.1) {
                  char = fiberDensity > 0.65 ? "8" : fiberDensity > 0.45 ? "0" : "$";
                } else {
                  char = fiberDensity > 0.4 ? "+" : ";";
                }

                // Bright silver illuminated iris fibers vs graphite depth
                const focusBoost = this.focusLevel * 0.16;
                if ((angle > 0.35 && angle < 1.35) && fiber > 0.25) {
                  color = secondaryGreen;
                  alpha = clamp((0.46 + fiber * 0.4 + focusBoost) * lidShadow, 0.28, 0.92);
                } else {
                  color = fiber > 0.2 ? "#F5F5F5" : fiber > -0.1 ? "#D4D4D4" : "#858585";
                  alpha = clamp((0.36 + fiberDensity * 0.52 + focusBoost) * lidShadow, 0.22, 0.94);
                }
              }
            }
          } else {
            // Sclera curvature: bright silver illuminated center vs soft graphite corner shadows
            const sphereZ = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, nx * nx * 0.82 + ny * ny * 0.48)));
            const cornerFade = clamp(1 - Math.pow(absX / 0.95, 2.05), 0.12, 1);
            const orgNoise = Math.sin(nx * 14 + ny * 9) * 0.08 + (hash2(c, r) - 0.5) * 0.12;
            const lum = clamp(sphereZ * lidShadow * lowerShadow * cornerFade + orgNoise, 0.08, 1);

            if (nx < -0.76 && Math.abs(ny - 0.04) < 0.14) {
              char = nx < -0.84 ? "%" : "&";
              color = nx < -0.85 ? accentColor : "#858585";
              alpha = 0.72 * cornerFade;
            } else if (absX > 0.83) {
              char = absX > 0.89 ? "%" : "#";
              color = "#525252";
              alpha = 0.56 * cornerFade;
            } else if (lum > 0.76) {
              char = hash2(c, r) > 0.62 ? ";" : ".";
              color = "#F5F5F5";
              alpha = 0.8 * lum;
            } else if (lum > 0.52) {
              char = hash2(c, r) > 0.5 ? ":" : "=";
              color = "#D4D4D4";
              alpha = 0.64 * lum;
            } else {
              char = "+";
              color = "#585858";
              alpha = 0.52 * lum;
            }
          }
        }

        if (!char || alpha <= 0.03) continue;

        let drawX = (c + 0.5) * this.cellW;
        let drawY = (r + 0.5) * this.cellH;

        if (rippleBoost > 0.05) {
          const idx = Math.floor(
            Math.abs((RIPPLE_CHARS.indexOf(char) + Math.round(rippleShift * 5) + 11) % RIPPLE_CHARS.length)
          );
          char = RIPPLE_CHARS[idx];
          if (rippleBoost > 0.24) color = accentColor;
          alpha = clamp(alpha + rippleBoost * 0.52, 0.24, 1);
        }

        if (scatterAmt > 0.01) {
          const sh1 = (hash2(c + 31, r + 17) - 0.5) * 2;
          const sh2 = (hash2(c + 9, r + 53) - 0.5) * 2;
          drawX += sh1 * this.width * 0.22 * scatterAmt;
          drawY += sh2 * this.height * 0.38 * scatterAmt;
          if (scatterAmt > 0.25) {
            const rampIdx = Math.floor(hash2(c, r + Math.floor(nowMs / 45)) * RAMP_CHARS.length);
            char = RAMP_CHARS[rampIdx];
            if (hash2(c, r) > 0.7) color = accentColor;
          }
        }

        if (converge < 0.999) {
          const h1 = hash2(c + this.scatterSeed, r);
          const h2 = hash2(c, r + this.scatterSeed);
          const scatterX = (h1 - 0.5) * this.width * 0.85;
          const scatterY = (h2 - 0.5) * this.height * 0.95;
          const ease = 1 - Math.pow(1 - converge, 3);
          drawX = lerp(drawX + scatterX, drawX, ease);
          drawY = lerp(drawY + scatterY, drawY, ease);
          alpha *= clamp(0.2 + ease * 0.8, 0, 1);
        }

        if (disperse > 0.01) {
          const distCenter = Math.hypot(nx, ny);
          const h1 = hash2(c + 11, r + 3);
          const h2 = hash2(c + 23, r + 19);
          const outScale = Math.pow(disperse, 1.2);
          drawX += (nx * 1.4 + (h1 - 0.5) * 1.2) * this.width * 0.32 * outScale;
          drawY += (ny * 1.2 + (h2 - 0.5) * 0.9) * this.height * 0.34 * outScale + disperse * 28;
          if (disperse > 0.35 && (c + r) % 3 === 0) {
            char = String(((c * 3 + r) % 9) + 1);
            color = distCenter < 0.4 ? accentColor : "#858585";
          }
          alpha *= clamp(1 - disperse * 0.72, 0.1, 1);
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillText(char, drawX, drawY);
      }
    }

    ctx.globalAlpha = 1;

    if (onMetrics && nowMs - this.lastMetricPublishMs > 85) {
      this.lastMetricPublishMs = nowMs;
      onMetrics({
        fps: this.currentFps,
        cursorX: ext.pointerX,
        cursorY: ext.pointerY,
        cols: this.cols,
        rows: this.rows,
        pupilRatio: this.pupilRatio,
        openness,
        state: this.behaviorState,
      });
    }
  }
}
