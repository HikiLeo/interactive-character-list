import ReactMarkdown from 'react-markdown';
import type { Attachment } from './Attachment';
import { attachmentId } from './Attachment';

export interface LinkContext {
  attachments: Attachment[];
  onOpen: (attachment: Attachment) => void;
}

export function websiteUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    return undefined;
  }
}

function safeUrl(value: string): string {
  if (value.startsWith('attachment:') && attachmentId.test(value.slice('attachment:'.length))) return value;
  return websiteUrl(value) ?? '';
}

export function MarkdownText({ text, links }: { text: string; links: LinkContext }) {
  return (
    <div className="markdown-text">
      <ReactMarkdown
        skipHtml
        disallowedElements={['img']}
        urlTransform={safeUrl}
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith('attachment:')) {
              const attachment = links.attachments.find(item => item.id === href.slice('attachment:'.length));
              return attachment
                ? <button type="button" className="inline-link" onClick={() => links.onOpen(attachment)}>{children}</button>
                : <span title="Вложение отсутствует">{children}</span>;
            }
            return href ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>;
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

