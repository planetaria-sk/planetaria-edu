/** A canvas context that records every call and every property written to it. */
export function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get: (_target, name) =>
        name === 'createRadialGradient' || name === 'createLinearGradient'
          ? (...args) => {
              log.push([name, ...args]);
              return { addColorStop: (...a) => log.push(['addColorStop', ...a]) };
            }
          : (...args) => log.push([name, ...args]),
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, typeof value === 'object' ? 'gradient' : value]);
        return true;
      },
    },
  );
  return { ctx, log };
}
