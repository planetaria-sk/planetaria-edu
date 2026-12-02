// Empty scaffold for the RED phase.
export const createProjection = () => ({ toScreen: () => ({}) });
export const sceneLayout = () => ({
  sun: {},
  earth: {},
  mars: {},
  orbits: { earth: [], mars: [] },
  signal: null,
  leg: null,
});
export const pathCrossesGlow = () => undefined;
export const drawScene = () => {};
