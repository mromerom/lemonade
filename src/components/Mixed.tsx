import { mixedParts } from '../lib/mixed';
import { useStressMarks } from '../lib/useStressMarks';
import { language } from '../languages';

/** English with the language being learned marked *like this*: that part in italics, with lang={language.code} for screen readers, and stress marks if the learner wants them. */
export default function Mixed({ text }: { text: string }) {
  const mark = useStressMarks();
  return (
    <>
      {mixedParts(text).map((part, i) =>
        i % 2 ? (
          <i key={i} lang={language.code}>
            {mark(part)}
          </i>
        ) : (
          part
        ),
      )}
    </>
  );
}
