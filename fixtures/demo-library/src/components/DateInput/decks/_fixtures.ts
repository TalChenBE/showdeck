/** Helper shared by the date-input decks. Not a deck: it has no `.decks` suffix. */
export function describeRange(from: string, to: string, locale = 'en-US'): string {
  if (!from || !to) return 'Pick both dates';
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  return `${fmt.format(new Date(from))} – ${fmt.format(new Date(to))} (${String(days)} days)`;
}
