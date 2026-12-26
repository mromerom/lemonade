/**
 * Checks every language's content (scripts/check-language.ts, once per
 * language, each in its own process: the app picks one language when it
 * starts). Runs before every build (npm run build) and on its own:
 * npm run check:content
 *
 * Errors in any language stop the build. Warnings don't.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LANGUAGE_RULES } from '../src/languages/rules';

const checker = fileURLToPath(new URL('./check-language.ts', import.meta.url));

const failed = LANGUAGE_RULES.filter(({ code, name }) => {
  console.log(`\n========== ${name} (${code}) ==========`);
  const run = spawnSync(process.execPath, [...process.execArgv, checker, code], { stdio: 'inherit' });
  return run.status !== 0;
});

process.exit(failed.length ? 1 : 0);
