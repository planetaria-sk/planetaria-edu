/**
 * Builds each answer once. For a state or a layout that the tests only read: asked again with the
 * same arguments, it is the same object, not another computation of the same curve.
 * @template {(...args: any[]) => any} F
 * @param {F} build
 * @returns {F}
 */
export function once(build) {
  const made = new Map();
  return /** @type {F} */ (
    (...args) => {
      const key = JSON.stringify(args);
      if (!made.has(key)) made.set(key, build(...args));
      return made.get(key);
    }
  );
}
