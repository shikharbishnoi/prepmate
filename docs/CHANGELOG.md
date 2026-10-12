# Changelog

All notable changes, architectural milestones, and stabilization sprints for the PrepMate learning platform are recorded here.

---

## Sprint Update: Audio Engine, Theming & UI Modernization

### 1. Web Audio API Singleton & 60fps Orb Sync (Task 22C)

Bypassed Chrome's AudioContext hardware limits and InvalidStateError by initializing a singleton audio graph using React refs (audioRef, audioCtxRef, analyserRef).

Set crossOrigin = "anonymous" to prevent CORS security blocks on audio frequency data.

Linked physical audio byte data to the <AiOrb/> using a native requestAnimationFrame loop and Framer Motion's imperative controls.set() to guarantee smooth 60fps animations, eliminating React render thrashing.

### 2. Audio Pipeline Lifecycle Hardening (Task 22C.1)

Injected audioRef.current.load() when swapping .src URLs to force Chromium to re-route media buffers into the connected AnalyserNode.

Fixed a React unmount race condition by removing eager .pause() calls from useEffect question-transition cleanups.

### 3. Universal Design System & Theming (Task 23)

Wrapped the Next.js app with next-themes (ThemeProvider) in providers.tsx.

Built an animated ThemeToggle component in navbar.tsx.

Purged legacy hardcoded colors (bg-blue-600, bg-white/90) across all routes and replaced them with Tailwind v4 @theme semantic tokens (bg-background, bg-primary, bg-muted) to enable universal Light/Dark modes.

### 4. Split-Screen Simulator Redesign (Task 24)

Extracted simulator sub-views into modular components (header-bar.tsx, interviewer-panel.tsx, candidate-panel.tsx).

Enclosed the AiOrb inside a dedicated min-h-[280px] wrapper with vertical flex gaps to prevent Framer Motion scale transforms from overlapping the prompt text.
