/**
 * English text with Spanish marked between asterisks: "Plans with *ir a*".
 * Mixed (components/Mixed.tsx) shows the Spanish in italics; plain() is for
 * places that take only a string (attributes, <option>, prompts to the AI).
 */
export function plain(text: string): string {
  return text.replace(/\*([^*]+)\*/g, '$1');
}

/** Splits marked text into [english, spanish, english, …]: odd indexes are Spanish. */
export function mixedParts(text: string): string[] {
  return text.split(/\*([^*]+)\*/);
}
