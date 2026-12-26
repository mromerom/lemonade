import { mixedParts } from '../lib/mixed';
import { language } from '../languages';

/** English with the language being learned marked *like this*: that part in italics, with lang={language.code} for screen readers. */
export default function Mixed({ text }: { text: string }) {
  return (
    <>
      {mixedParts(text).map((part, i) =>
        i % 2 ? (
          <i key={i} lang={language.code}>
            {part}
          </i>
        ) : (
          part
        ),
      )}
    </>
  );
}
