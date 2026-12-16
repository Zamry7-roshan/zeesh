/*
 * A tiny shared signal between the 3D scene and the site preloader.
 * Kept free of three.js so the preloader (on every page) stays light.
 *
 *   expectScene()      a page with the 3D film calls this as it loads
 *   reportProgress(p)  the scene reports real asset progress (0–100)
 *   markSceneReady()   the scene is built and drawn: the preloader may leave
 */

type State = { expected: boolean; progress: number; ready: boolean };
type Listener = (s: State) => void;

const state: State = { expected: false, progress: 0, ready: false };
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l(state));

export function expectScene() {
  state.expected = true;
  emit();
}

export function reportProgress(p: number) {
  if (p <= state.progress) return;
  state.progress = Math.min(100, p);
  emit();
}

export function markSceneReady() {
  state.ready = true;
  state.progress = 100;
  emit();
}

export function getLoadingState(): Readonly<State> {
  return state;
}

export function subscribeLoading(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
