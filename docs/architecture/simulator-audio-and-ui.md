# Simulator Architecture: Audio Pipeline & Modular UI System

This document provides a formal, comprehensive architectural reference for the PrepMate Mock Interview Simulator (`apps/web/src/app/simulator/[sessionId]/page.tsx`). It details the hardware constraints, Web Audio API mechanics, lifecycle invariants, and design system decisions that govern real-time audio synchronization and the split-screen user interface.

---

## 1. System Context & Constraints

The Mock Interview Simulator operates at the intersection of browser hardware APIs (Web Audio API, Web Speech API) and declarative UI state (React 19, Next.js App Router). Coordinating these systems introduces specific browser-level constraints that dictate the application's architecture.

### Hardware & Browser Limits

1. **Active AudioContext Quotas:**  
   Chromium and WebKit enforce strict limits on the number of concurrently active `AudioContext` instances per origin (typically between 4 and 6 instances). Attempting to instantiate a new `AudioContext` on every interview question rapidly exhausts the browser's hardware audio graph, resulting in:
   - Silent failures on subsequent audio playbacks.
   - Browser console warnings: `Hardware audio resources exhausted`.
   - Complete muting of the simulator.

2. **`createMediaElementSource` Single-Attachment Invariant:**  
   According to the W3C Web Audio API specification, an `HTMLMediaElement` (such as an `<audio>` tag) can only be wrapped by a single `MediaElementAudioSourceNode` throughout its entire DOM lifecycle.  
   Re-invoking `audioContext.createMediaElementSource(audioElement)` on an element that was previously connected throws an unrecoverable runtime exception:
   ```text
   InvalidStateError: Failed to execute 'createMediaElementSource' on 'AudioContext':
   HTMLMediaElement already connected.
   ```
   To satisfy this invariant, both the `AudioContext` and the media element source node must be instantiated as long-lived singletons stored in persistent React refs (`audioCtxRef`, `analyserRef`, `currentAudioRef`).

### CORS Isolation & Frequency Data Tainting

The Web Audio API enforces strict Cross-Origin Resource Sharing (CORS) security policies on audio processing nodes:

- When streaming synthesized audio from an API server (e.g., `http://localhost:3001` or a remote TTS backend) into an application hosted on a different origin (e.g., `http://localhost:3000`), the browser classifies the audio stream as cross-origin media.
- If cross-origin credentials and headers are not properly negotiated:
  - The audio will still play through the user's speakers via standard media routing.
  - **The `AnalyserNode` frequency buffer will be zeroed out completely.** Every call to `analyser.getByteFrequencyData(array)` returns an array populated entirely with `0`s to prevent cross-origin side-channel timing attacks.
- **Mandatory Countermeasure:**
  1. The audio element or fetch request must explicitly declare anonymous cross-origin usage:
     ```typescript
     audioRef.current.crossOrigin = 'anonymous';
     ```
  2. For raw buffer decoding (`ctx.decodeAudioData(arrayBuffer)`), fetch requests must send proper `Authorization` headers with CORS pre-flight support.

### Render Performance: 60Hz Polling vs. React Reconciliation

A core requirement of the simulator is driving visual fluctuation in the `<AIOrb/>` synchronized with spoken speech.

- **The Anti-Pattern (React State Binding):**  
  Binding audio frequency polling to React `useState` at 60Hz (once every 16.6ms) forces 60 complete re-renders of the component tree per second. In a complex page containing inputs, timers, and transcripts, this results in:
  - Excessive React Fiber reconciliation overhead.
  - Garbage collection spikes from discarded VDOM representations.
  - Frame drops, audio stuttering, and severe input lag for typing or speech recognition.
- **The Solution (Direct Imperative RAF Loop):**  
  The audio frequency analysis loop runs completely outside of React's render tree using native `requestAnimationFrame`. Frequency data is sampled directly from the Web Audio hardware buffer and piped into Framer Motion motion values (`orbRef.current.setAmplitude(average)`) via imperative DOM transforms, bypassing React re-renders entirely.

---

## 2. The Singleton Audio Pipeline Architecture

### Audio Hardware Topology

The diagram below traces the end-to-end data flow from synthesized audio bytes to user audio output and parallel 60fps orb visualization:

```text
┌────────────────────────────────────────────────────────┐
│                   Audio Ingestion                      │
│   Cloud TTS API (MP3 Stream) / ArrayBuffer Payload     │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│             HTMLAudioElement / Buffer Source           │
│        crossOrigin = "anonymous" | Singleton           │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│            MediaElementAudioSourceNode /               │
│               AudioBufferSourceNode                    │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│                  AnalyserNode (FFT: 256)               │
│          Frequency Bin Count: 128 data points          │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
   (Physical Audio Path)         (Visual Feedback Path)
              │                            │
              ▼                            ▼
┌───────────────────────────┐  ┌─────────────────────────┐
│   AudioDestinationNode    │  │ requestAnimationFrame   │
│   (Physical Speakers)     │  │ (Recursive 60fps Loop)  │
└───────────────────────────┘  └───────────┬─────────────┘
                                           │
                                           │ AnalyserNode.getByteFrequencyData()
                                           │ Compute Average RMS / Frequency
                                           ▼
                               ┌─────────────────────────┐
                               │   AIOrb Imperative Ref  │
                               │   orbRef.setAmplitude() │
                               └───────────┬─────────────┘
                                           │
                                           │ Framer Motion useTransform
                                           ▼
                               ┌─────────────────────────┐
                               │   GPU Scale Transform   │
                               │  (Zero React Re-renders)│
                               └─────────────────────────┘
```

### Parallel Animation Bypass

1. **Frequency Sampling:**  
   During question playback, `startAnalyzerLoop()` initiates a persistent recursive `requestAnimationFrame` callback.
2. **Data Extraction:**  
   On each frame, `analyser.getByteFrequencyData(dataArray)` writes 128 frequency bins (ranging from 0 to 255) into a pre-allocated `Uint8Array`.
3. **RMS / Amplitude Normalization:**  
   The array is averaged to produce an instantaneous volume amplitude:
   ```typescript
   let sum = 0;
   for (let i = 0; i < dataArray.length; i++) {
     sum += dataArray[i];
   }
   const average = sum / dataArray.length;
   orbRef.current?.setAmplitude(average);
   ```
4. **Hardware-Accelerated Translation:**  
   Inside `<AIOrb/>`, the incoming amplitude maps directly to a Framer Motion `MotionValue`. This applies CSS `transform: scale(...)` via GPU compositing, eliminating layout recalculations and style recalculation costs on the main thread.

---

## 3. Lifecycle Invariants & Edge-Case Guardrails

To prevent memory leaks, broken audio routing, and race conditions across multiple interview questions, the simulator enforces three strict lifecycle invariants:

### 1. Chromium Media Buffer Re-binding (`.load()`)

When utilizing `HTMLAudioElement` for audio streaming, updating `audio.src = newUrl` in Chromium does not immediately re-route the internal decoding stream into the pre-attached `MediaElementAudioSourceNode`.

- Without an explicit reload, Chromium's media pipeline can remain bound to the previous, drained buffer, playing silence on subsequent questions while the analyser reports zeroed frequency data.
- **Invariant:** Whenever swapping `.src` URLs, `audioRef.current.load()` must be invoked immediately before `.play()` to flush and re-bind Chromium's media graph.
- _Note:_ In raw buffer decoding mode (`decodeAudioData`), a fresh, lightweight `AudioBufferSourceNode` is connected to the persistent `AnalyserNode` per question, completely avoiding Chromium media element stream bugs.

### 2. Cleanup Decoupling (Transition Cleanups vs. Final Unmount)

A critical failure mode in React applications using audio is performing eager audio destruction in effect dependency cleanup functions:

- If `useEffect(..., [currentQuestionIndex])` executes `audio.pause()` or closes the `AudioContext` on cleanup, any fast re-render or immediate question transition triggers the cleanup of the _outgoing_ question simultaneously with the setup of the _incoming_ question.
- This creates a race condition where the incoming question's playback is paused before it even starts.
- **Invariant:**
  - **Question-Transition Cleanups (`[currentQuestionIndex]`):** Only cancel active timers (`clearTimeout`), abort SpeechSynthesis utterances, and cancel active animation frames (`cancelAnimationFrame`).
  - **Final Unmount Cleanup (`[]`):** Only the component unmount effect is authorized to pause media streams, stop buffer sources, disconnect audio nodes, and close the `AudioContext` (`audioCtxRef.current.close()`).

### 3. Teardown Responsibility & Memory Leak Prevention

When neural TTS responses or generated audio streams are converted into Blob URLs (`URL.createObjectURL(blob)`):

- Browsers maintain internal memory references to the allocated Blob as long as the document context is alive or until explicitly released.
- Across a 10-question interview session, unreleased Blobs cause cumulative memory leakage.
- **Invariant:** All created object URLs must be explicitly revoked via `URL.revokeObjectURL(url)` inside the `audio.onended` handler or during unmount error handlers.

---

## 4. Design System & Modular UI Architecture

### Tailwind CSS v4 Semantic Token Strategy

PrepMate's UI is built on a theme-agnostic design system that guarantees consistent contrast across Light and Dark modes.

1. **Central Token Definition (`globals.css`):**  
   Tailwind CSS v4 replaces legacy JavaScript-based config files with native `@theme` directives and CSS variables:
   ```css
   :root {
     --background: oklch(1 0 0);
     --foreground: oklch(0.145 0 0);
     --card: oklch(1 0 0);
     --primary: oklch(0.205 0 0);
     --muted: oklch(0.97 0 0);
     --border: oklch(0.922 0 0);
   }

   .dark {
     --background: oklch(0.145 0 0);
     --foreground: oklch(0.985 0 0);
     --card: oklch(0.145 0 0);
     --primary: oklch(0.985 0 0);
     --muted: oklch(0.269 0 0);
     --border: oklch(0.269 0 0);
   }
   ```
2. **Universal Theme Switching:**  
   `next-themes` manages the root `.dark` class dynamically. By avoiding hardcoded utility classes (such as `bg-white` or `bg-slate-900`) and using semantic tokens (`bg-background`, `bg-card`, `text-primary`), all components adapt immediately without style recalculations or CSS duplication.

### Modular Split-Screen Decomposition

The simulator interface is decomposed into three isolated, purpose-built components located in [`apps/web/src/components/simulator/`](file:///Users/shikharbishnoi/Desktop/Antigravity_projects/prepmate/apps/web/src/components/simulator):

```text
┌────────────────────────────────────────────────────────────────────────┐
│                               HeaderBar                                │
│   [Elapsed Time: 02:45]   [Question 2 / 5 (40%)]   [Theme] [End Interview]│
└────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────┬─────────────────────────────────────┐
│        InterviewerPanel          │           CandidatePanel            │
│                                  │                                     │
│  [Difficulty] [Category]         │  [Voice Mode | Text Mode]    [You]  │
│                                  │                                     │
│  ┌────────────────────────────┐  │  ┌───────────────────────────────┐  │
│  │   Protected Orb Wrapper    │  │  │  Live Transcript / Textarea   │  │
│  │      min-h-[280px]         │  │  │                               │  │
│  │        (<AIOrb/>)          │  │  │  "I think React's virtual..." │  │
│  └────────────────────────────┘  │  └───────────────────────────────┘  │
│                                  │                                     │
│  "Explain the difference between │  [Mic Toggle] Listening             │
│   state and refs in React."      │  [Skip Question]   [Submit Answer]  │
│                                  │                                     │
│  [Voice Engine: Neural ▼]        │                                     │
└──────────────────────────────────┴─────────────────────────────────────┘
```

1. **[`HeaderBar`](file:///Users/shikharbishnoi/Desktop/Antigravity_projects/prepmate/apps/web/src/components/simulator/header-bar.tsx):**
   - Displays real-time session elapsed time formatted as `MM:SS`.
   - Tracks 1-based question progression (`currentQuestionIndex + 1` of `totalQuestions`) with an animated progress bar.
   - Hosts the `ThemeToggle` action and session termination trigger (`onEndInterview`).

2. **[`InterviewerPanel`](file:///Users/shikharbishnoi/Desktop/Antigravity_projects/prepmate/apps/web/src/components/simulator/interviewer-panel.tsx):**
   - Serves as the AI interviewer's host console, displaying question difficulty and category tags.
   - **Protected Orb Bounding Box:** Encloses `<AIOrb/>` within a dedicated `min-h-[280px] w-full flex items-center justify-center` container paired with `gap-12 md:gap-16`. This physical DOM reservation ensures that dynamic Framer Motion scale transforms (scaling up to 1.5x during loud audio) never visually collide with or obscure the question text below.
   - Provides on-the-fly switching between Neural and Native TTS engines.

3. **[`CandidatePanel`](file:///Users/shikharbishnoi/Desktop/Antigravity_projects/prepmate/apps/web/src/components/simulator/candidate-panel.tsx):**
   - Controls candidate input through a tabbed dual-mode interface:
     - **Voice Mode:** Integrates with the continuous `SpeechRecognition` loop, showing live word counts, audio waveform status, and speech state hints ("Listening", "Mic paused while AI is speaking").
     - **Text Mode:** Provides a clean textarea for manual typing fallback, directly syncing inputs to `transcriptRef` to prevent stale closure reads during mutation submission.
   - Exposes discrete action triggers for skipping questions and finalizing response submissions.
