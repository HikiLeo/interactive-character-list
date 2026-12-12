export type AttachmentKind = 'image' | 'note' | 'project';

export interface Attachment {
  id: string;
  name: string;
  kind: AttachmentKind;
  blob: Blob;
}

export const attachmentTypes: Record<AttachmentKind, readonly string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
  note: ['text/markdown'],
  project: ['application/json'],
};

export const maxAttachmentBytes = 32 * 1024 * 1024;
export const attachmentId = /^[a-f0-9-]{36}$/i;

export function checkAttachment(attachment: Attachment): Attachment {
  if (!attachmentId.test(attachment.id) || !attachment.name.trim()
    || !attachmentTypes[attachment.kind]?.includes(attachment.blob.type)) {
    throw new Error('Вложение повреждено или имеет неподдерживаемый формат.');
  }
  if (attachment.blob.size > maxAttachmentBytes) throw new Error('Одно вложение может занимать до 32 МиБ.');
  return attachment;
}

export function createAttachment(kind: AttachmentKind, name: string, blob: Blob): Attachment {
  return checkAttachment({ id: crypto.randomUUID(), kind, name: name.trim(), blob });
}

export function attachmentLink({ id, name }: Attachment): string {
  const label = name.replace(/[\\[\]]/g, '\\$&').replace(/[\r\n]/g, ' ');
  return `[${label}](attachment:${id})`;
}

export function appendMarkdown(text: string, markdown: string): string {
  return text.trim() ? `${text.trimEnd()}\n\n${markdown}` : markdown;
}
