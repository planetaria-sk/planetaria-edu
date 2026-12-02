// Empty scaffold for the RED phase.
export const WINDOW_START = undefined;
export const WINDOW_END = undefined;
export const DEFAULT_TIME = undefined;
export const ORBITAL_RATE = undefined;
export const SIGNAL_PLAY_SECONDS = undefined;
export const REPLY_HOLD = undefined;
export const signalRate = () => NaN;
export const extremes = () => ({ nearest: {}, farthest: {}, longestLightTime: {} });
export const computeState = () => ({ path: {} });
export const frameState = () => ({ signal: null });
export const createSimulationClock = () => ({
  play() {},
  pause() {},
  resume() {},
  advance() {},
  seek() {},
});
export const createSession = () => ({
  getState: () => ({}),
  send: () => undefined,
  scrub() {},
  preset() {},
  setSunEffects() {},
  step() {},
  reset() {},
  subscribe: () => () => {},
});
