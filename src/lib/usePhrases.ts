import { useEffect, useState } from 'react';
import { loadPhrases, type PhraseTable } from './englishPhrases';

/** The English phrase table, once it has loaded (undefined until then, or if it can't). */
export function usePhrases(): PhraseTable | undefined {
  const [table, setTable] = useState<PhraseTable>();
  useEffect(() => {
    let live = true;
    loadPhrases().then(
      (t) => live && setTable(t),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);
  return table;
}
