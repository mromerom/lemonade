/**
 * English text with the language being learned marked between asterisks: "Plans with *ir a*".
 * Mixed (components/Mixed.tsx) shows the marked parts in italics; plain() is for
 * places that take only a string (attributes, <option>, prompts to the AI).
 */
export function plain(text: string): string {
  return text.replace(/\*([^*]+)\*/g, '$1');
}

/** Splits marked text into [english, marked, english, …]: odd indexes are in the language. */
export function mixedParts(text: string): string[] {
  return text.split(/\*([^*]+)\*/);
}
