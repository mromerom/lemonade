import { language } from '../languages';

/**
 * One request to the AI check (/api/check, server/check.ts), in the language
 * being learned. Throws when it can't be reached (offline, the preview, no
 * API key), with `what` in the message; callers fall back to working without it.
 */
export async function askAi<T>(what: string, request: { mode?: string } & Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...request, language: language.code }),
  });
  if (!res.ok) throw new Error(`${what} failed: ${res.status}`);
  return (await res.json()) as T;
}
