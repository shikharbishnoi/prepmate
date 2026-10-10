# Simulator Component Architecture & Debugging Guide

This document maps the entire architecture, state management, and Web Audio/Speech pipelines of the `SimulatorPage` component (`app/simulator/[sessionId]/page.tsx`). It is designed to help you trace and isolate the race condition preventing the AI Orb from fluctuating on subsequent questions.

---

## 1. Core Responsibility

The `SimulatorPage` component acts as the **central state machine** for the mock interview experience. Its primary responsibilities are:

1. **Managing the Conversation Loop:** Toggling seamlessly between the AI asking a question (`INTERVIEWER_SPEAKING`), the user answering (`USER_TURN`), and processing the submission (`PROCESSING`).
2. **Audio I/O Pipeline:** Orchestrating the browser's `SpeechRecognition` API (to transcribe the user) and a dual-engine Text-to-Speech system (Native Browser TTS + Neural Cloud TTS).
3. **High-Performance Visuals:** Syncing the neural audio frequencies to the `AIOrb` component at 60 frames per second using the Web Audio API without triggering React render cycles.

---

## 2. State & Refs Breakdown

### React State (Triggers Re-renders)

- `currentQuestionIndex` (number): Drives the progression of the interview.
- `sessionState` (string): The master state machine (`INTERVIEWER_SPEAKING` | `USER_TURN` | `PROCESSING` | `COMPLETED`).
- `ttsEngine` ('neural' | 'native'): The currently active TTS backend.
- `transcript` / `interimText` (string): The live transcription results shown in the UI.

### React Refs (Bypasses Re-renders & Stale Closures)

Because the Web Audio and Web Speech APIs operate entirely outside of React's lifecycle, they require mutable `useRef` hooks to persist across renders and prevent stale closures:

- **`transcriptRef`**: Mirrors the `transcript` state. The `handleDoneAnswering` callback uses this to submit the final text, ensuring it never captures an old, stale version of the transcript state.
- **`recognitionRef`**: Holds the singleton `SpeechRecognition` instance. We initialize the microphone only once on mount to prevent the browser from constantly asking for microphone permissions or thrashing the hardware.
- **`userFinishedRef`**: A boolean kill-switch. When the user finishes speaking or an error occurs, this flag stops the `SpeechRecognition.onend` event from infinitely restarting the mic.
- **`currentAudioRef`**: Holds the active `AudioBufferSourceNode` (for neural) or `HTMLAudioElement` so we can immediately `.stop()` or `.pause()` it if the user skips a question mid-speech.
- **`audioCtxRef` & `analyserRef`**: The singleton Web Audio API graph. Browsers strict-limit the number of `AudioContext` instances allowed per page (usually ~6). We must reuse a single instance.
- **`rafRef`**: Stores the `requestAnimationFrame` ID so the 60fps loop can be cleanly canceled (`cancelAnimationFrame`) when audio stops.
- **`orbRef`**: Holds the imperative handle (`setAmplitude`) to the `AIOrb`, allowing us to scale the orb visually thousands of times per minute without causing React to re-render the entire page.

---

## 3. The Audio Pipeline (Step-by-Step)

When a new question is triggered, the neural audio pipeline executes as follows:

1. **Trigger:** `currentQuestionIndex` increments, changing the `currentQuestion`.
2. **Cleanup:** Any currently playing audio or active `requestAnimationFrame` loops are instantly canceled.
3. **Delay:** A 500ms timeout breathes life into the UI before firing `playNeuralTts`.
4. **Fetch:** The browser fetches the raw bytes (`ArrayBuffer`) of the generated audio from the NestJS backend.
5. **Singleton Init:** If it's the first question, a new `AudioContext` and `AnalyserNode` are created.
6. **Decode:** The raw bytes are decoded into an `AudioBuffer` via `ctx.decodeAudioData()`. This specifically bypasses known Chromium bugs associated with routing Blob URLs through `<audio>` tags.
7. **Node Creation:** A fresh `AudioBufferSourceNode` is created, assigned the buffer, and connected to the singleton `AnalyserNode`.
8. **Loop Start:** `startAnalyzerLoop()` is called. It spawns a recursive `requestAnimationFrame` loop that reads the frequency data (`getByteFrequencyData`) and pushes it to `orbRef.current.setAmplitude()`.
9. **Playback Start:** `source.start(0)` is fired, and sound plays out of the speakers.

---

## 4. React Lifecycle & Cleanup (`useEffect` Hooks)

The component isolates its side effects into strict boundaries to prevent collisions:

#### `Effect 1`: Microphone Initialization (Mount Only)

- **Trigger:** `[]` (Runs once on mount).
- **Action:** Instantiates `SpeechRecognition` and assigns event listeners (`onresult`, `onend`).
- **Cleanup:** Runs on unmount. Aborts the mic hardware.

#### `Effect 2`: Microphone Lifecycle (Watches `sessionState`)

- **Trigger:** `[sessionState]`
- **Action:** If `USER_TURN`, it calls `recognition.start()`. For any other state, it calls `recognition.abort()`.
- **Cleanup:** None directly, as it acts purely as a state-driven toggle.

#### `Effect 3`: TTS Coordinator (Watches `currentQuestion` & `ttsEngine`)

- **Trigger:** `[currentQuestionIndex, data?.session?.status, currentQuestion, ttsEngine, token]`
- **Action:** Fires `playNeuralTts` or `playNativeTts` when a question appears.
- **Cleanup:** `clearTimeout` for the 500ms delay, and `window.speechSynthesis.cancel()`. Note: We specifically removed the `AudioBufferSourceNode` pause from here because React 18 strict mode and dependency updates were causing premature audio cancellation.

#### `Effect 4`: Master Audio Cleanup (Unmount Only)

- **Trigger:** `[]`
- **Action:** None.
- **Cleanup:** Runs only when navigating away from the page. Hard-stops the `currentAudioRef`, cancels `rafRef`, and explicitly closes the `audioCtxRef`.

---

## 5. Potential Race Conditions (Debugging Focus)

Based on the architecture, if the AI Orb works on Question 1 but fails to fluctuate on Question 2, the race condition is occurring at the intersection of the Web Audio graph and the React cleanup cycle. Focus your `console.log` efforts here:

### Suspect 1: `cancelAnimationFrame` Collision

Look at lines 253-257 inside `Effect 3`:

```typescript
if (rafRef.current) {
  cancelAnimationFrame(rafRef.current);
  orbRef.current?.setAmplitude(0);
}
```

**The Theory:** If `Effect 3` is somehow re-triggered _after_ `playNeuralTts` has already started `startAnalyzerLoop()`, this code will instantly kill the 60fps loop, silencing the orb while the audio continues to play.
**Test:** Comment out this block completely and see if the orb survives on Question 2.

### Suspect 2: AudioContext State Suspension

Look at line 378:

```typescript
if (ctx.state === 'suspended') {
  await ctx.resume();
}
```

**The Theory:** Browsers aggressively suspend `AudioContext` instances when not actively playing sound. If the context transitions to a state other than `'suspended'` (like `'interrupted'` on Safari/iOS, or silently `'closed'`), `resume()` is never called, and the `AnalyserNode` freezes.
**Test:** Log `ctx.state` immediately before `source.start(0)`. If it is anything but `'running'`, the graph is dead.

### Suspect 3: React 18 Strict Mode Singleton Thrashing

**The Theory:** In React development mode, effects are mounted, unmounted, and remounted instantly. If the `audioCtxRef` is instantiated, then the component hot-reloads or double-fires, you may have orphaned `requestAnimationFrame` loops writing to dead `refs`.
**Test:** Look at your `console.log(audioCtxRef?.current, 'log a')`. Does it print multiple different objects over the lifecycle of the second question? If the ref was wiped or replaced, the orb is listening to a ghost node.
