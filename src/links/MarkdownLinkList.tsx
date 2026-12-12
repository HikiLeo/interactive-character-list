import { useMemo } from 'react';
import { listMarkdownLinks, removeMarkdownLink } from './markdownLinks';

export function MarkdownLinkList({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const links = useMemo(() => listMarkdownLinks(value), [value]);
  if (!links.length) return null;

  return (
    <section className="markdown-link-list" aria-label="Ссылки в тексте">
      <ul>
        {links.map(link => (
          <li key={link.start}>
            <span>{link.label}</span>
            <button type="button" aria-label={`Удалить ссылку «${link.label}»`} onClick={() => onChange(removeMarkdownLink(value, link))}>
              Удалить
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
