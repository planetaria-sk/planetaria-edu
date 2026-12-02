/**
 * A calendar date in words, composed from the locale file: the month name (in the grammatical
 * form the language needs in a date) and one pattern. The platform's locale services are not
 * used, so a date renders identically in every browser and in every rendered frame.
 */

/**
 * @param {{ year: number, month: number, day: number }} date
 * @param {(key: string, tokens?: Record<string, string | number>) => string} t
 */
export function formatDate({ year, month, day }, t) {
  const whole = [year, month, day].every(Number.isInteger);
  if (!whole || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new RangeError(`not a calendar date: ${year}-${month}-${day}`);
  }
  return t('date.long', { day, month: t(`date.month.${month}`), year });
}
