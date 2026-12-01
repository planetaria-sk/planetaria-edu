// Statistical checks for star fields. Every threshold is derived analytically from the null
// hypothesis "positions are independent uniform draws", not tuned to any output.
//
// Cell counts: positions are binned into a 10 x 10 grid (100 cells). Under the null the counts
// are multinomial, and Pearson's chi-square statistic has df = 99. Two-sided test at the 0.1%
// level per tail: lower critical value 61.1365, upper critical value 148.2304 (computed from
// the chi-square distribution; the df = 15 value from the same routine, 37.697, matches the
// standard table). A regular grid or any tiled pattern gives a statistic far below the lower
// bound; a line or a cluster gives one far above the upper bound.
//
// Correlations: under independence the sample correlation of N pairs has standard deviation
// about 1/sqrt(N). The bound is 5 standard deviations, 5/sqrt(N). A diagonal line has
// |r| = 1. The same bound applies to x against y, x against brightness, y against
// brightness and to consecutive stars (x_i against x_{i+1}).

export const CHI2_LOW = 61.1365;
export const CHI2_HIGH = 148.2304;
export const CELLS = 10;

function correlation(a, b) {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  }
  return sab / Math.sqrt(saa * sbb);
}

/** @param {{x:number,y:number,brightness:number}[]} stars  @param {number} width @param {number} height */
export function analyse(stars, width, height) {
  const n = stars.length;
  const counts = new Array(CELLS * CELLS).fill(0);
  for (const s of stars) {
    const cx = Math.min(CELLS - 1, Math.floor((s.x / width) * CELLS));
    const cy = Math.min(CELLS - 1, Math.floor((s.y / height) * CELLS));
    counts[cy * CELLS + cx]++;
  }
  const expected = n / counts.length;
  const chi2 = counts.reduce((sum, o) => sum + (o - expected) ** 2 / expected, 0);
  const xs = stars.map((s) => s.x / width);
  const ys = stars.map((s) => s.y / height);
  const bs = stars.map((s) => s.brightness);
  const seen = new Set(stars.map((s) => `${s.x},${s.y}`));
  return {
    n,
    chi2,
    corrXY: correlation(xs, ys),
    corrXB: correlation(xs, bs),
    corrYB: correlation(ys, bs),
    corrSeqX: correlation(xs.slice(0, -1), xs.slice(1)),
    duplicates: n - seen.size,
    corrBound: 5 / Math.sqrt(n),
  };
}

/** @returns {string[]} the names of the checks that fail; empty for a natural-looking field. */
export function failures(a) {
  const out = [];
  if (a.chi2 < CHI2_LOW) out.push('too regular (chi-square below the lower bound)');
  if (a.chi2 > CHI2_HIGH) out.push('clustered or lined up (chi-square above the upper bound)');
  for (const k of ['corrXY', 'corrXB', 'corrYB', 'corrSeqX']) {
    if (Math.abs(a[k]) > a.corrBound) out.push(`${k} beyond 5 sigma`);
  }
  if (a.duplicates > 0) out.push('repeated positions');
  return out;
}
