import { curriculum, shortCite } from '../content/curriculum';
import Mixed from './Mixed';

/** Text with *marked* words in the language and {key} citations shown as (Author, year), linked to the references list on the same page. */
export default function Cited({ text }: { text: string }) {
  const parts = text.split(/(\{[a-z0-9-]+\})/);
  return (
    <>
      {parts.map((part, i) => {
        const key = /^\{([a-z0-9-]+)\}$/.exec(part)?.[1];
        if (!key) return <Mixed key={i} text={part} />;
        const ref = curriculum.sources[key];
        if (!ref) return part;
        return (
          <a key={i} href={`#ref-${key}`} title={ref} onClick={(e) => scrollToRef(e, key)}>
            ({shortCite(ref)})
          </a>
        );
      })}
    </>
  );
}

function scrollToRef(e: React.MouseEvent, key: string) {
  // The app may use a hash router, so never let the browser change the hash.
  // With no references list on the screen, the link's title shows the reference.
  e.preventDefault();
  const el = document.getElementById(`ref-${key}`);
  if (!el) return;
  // The references list is collapsed by default: open it first.
  const details = el.closest('details');
  if (details) details.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}
