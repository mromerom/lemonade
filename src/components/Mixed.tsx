import { mixedParts } from '../lib/mixed';

/** English with Spanish marked *like this*: the Spanish in italics, with lang="es" for screen readers. */
export default function Mixed({ text }: { text: string }) {
  return (
    <>
      {mixedParts(text).map((part, i) =>
        i % 2 ? (
          <i key={i} lang="es">
            {part}
          </i>
        ) : (
          part
        ),
      )}
    </>
  );
}
