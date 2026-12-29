import { Children, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from 'react';
import { language } from '../languages';
import { useStressMarks } from '../lib/useStressMarks';

type LangProps<T extends ElementType> = { as?: T; children?: ReactNode } & Omit<
  ComponentPropsWithoutRef<T>,
  'as' | 'children' | 'lang'
>;

/**
 * Text in the language being learned, from Lemonade's own content: a <span>
 * (or `as`) with lang set, and stress marks if the learner wants them. Only
 * its own text is marked, not text inside elements within it. Not for what
 * the learner typed or the AI wrote: their stress isn't known.
 */
export default function Lang<T extends ElementType = 'span'>({ as, children, ...rest }: LangProps<T>) {
  const Tag: ElementType = as ?? 'span';
  const mark = useStressMarks();
  return (
    <Tag lang={language.code} {...rest}>
      {Children.map(children, (child) => (typeof child === 'string' ? mark(child) : child))}
    </Tag>
  );
}
