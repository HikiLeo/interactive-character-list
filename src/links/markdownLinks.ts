import type { Nodes } from 'mdast';
import { toString } from 'mdast-util-to-string';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const parser = unified().use(remarkParse);

interface MarkdownLink {
  label: string;
  start: number;
  end: number;
}

export function listMarkdownLinks(source: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];

  function collect(node: Nodes) {
    if (node.type === 'link' || node.type === 'linkReference') {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (start != null && end != null) {
        links.push({ label: toString(node) || 'Ссылка без названия', start, end });
      }
    } else if ('children' in node) {
      node.children.forEach(collect);
    }
  }

  collect(parser.parse(source));
  return links;
}

export function removeMarkdownLink(source: string, { start, end }: MarkdownLink): string {
  const lineStart = source.lastIndexOf('\n', start - 1) + 1;
  const nextLine = source.indexOf('\n', end);
  const lineEnd = nextLine === -1 ? source.length : nextLine;
  if (!source.slice(lineStart, start).trim() && !source.slice(end, lineEnd).trim()) {
    return (source.slice(0, lineStart) + source.slice(nextLine === -1 ? lineEnd : lineEnd + 1)).trimEnd();
  }
  return source.slice(0, start) + source.slice(end);
}

export function legacyTextLabel(source: string): string {
  if (/\r|\n/.test(source)) return '';
  const [paragraph, extra] = parser.parse(source).children;
  if (extra || paragraph?.type !== 'paragraph' || paragraph.children.length !== 1) return '';
  const [child] = paragraph.children;
  return child.type === 'text' ? child.value : '';
}
