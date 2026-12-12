import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { importProject } from '../storage/JsonSerializer';
import { restoreProject, type ProjectState } from '../storage/ProjectSnapshot';
import type { Attachment } from './Attachment';
import { EmbeddedProject } from './EmbeddedProject';
import { MarkdownText } from './MarkdownText';
import { valuesInProject, type EmbeddedValue } from './embeddedValues';

export interface AttachmentScope {
  attachments: Attachment[];
  path: string[];
  defaults: EmbeddedValue[];
}

type Content = { type: 'image'; url: string }
  | { type: 'note'; text: string }
  | { type: 'project'; project: ProjectState }
  | { type: 'error'; message: string };

export function AttachmentDialog({ attachment, scope, embeddedValues, onOpen, onUpdate, onClose }: {
  attachment: Attachment;
  scope: AttachmentScope;
  embeddedValues: EmbeddedValue[];
  onOpen: (attachment: Attachment, scope: AttachmentScope) => void;
  onUpdate: (value: EmbeddedValue) => Promise<boolean>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [content, setContent] = useState<Content>();

  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    async function read(): Promise<Content> {
      switch (attachment.kind) {
        case 'image':
          url = URL.createObjectURL(attachment.blob);
          return { type: 'image', url };
        case 'note':
          return { type: 'note', text: await attachment.blob.text() };
        case 'project':
          return { type: 'project', project: await restoreProject(await importProject(attachment.blob)) };
      }
    }
    void read().then(result => {
      if (active) setContent(result);
    }).catch(reason => {
      if (active) setContent({ type: 'error', message: reason instanceof Error ? reason.message : 'Не удалось открыть вложение.' });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attachment]);

  const projectScope: AttachmentScope | undefined = content?.type === 'project'
    ? {
      attachments: content.project.attachments,
      path: [...scope.path, attachment.id],
      defaults: [...content.project.embeddedValues, ...valuesInProject(scope.defaults, [attachment.id])],
    }
    : undefined;

  return (
    <dialog
      className="attachment-dialog"
      aria-labelledby={heading}
      ref={dialog}
      onClose={onClose}
    >
      <div className="attachment-heading">
        <h2 id={heading}>{attachment.name}</h2>
        <button type="button" aria-label="Закрыть вложение" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <div className="attachment-body">
        {!content && <p role="status">Открываем вложение…</p>}
        {content?.type === 'image' && (
          <img
            src={content.url}
            alt={attachment.name}
            onError={() => setContent({ type: 'error', message: 'Не удалось открыть изображение.' })}
          />
        )}
        {content?.type === 'note' && (
          <MarkdownText text={content.text} links={{ attachments: scope.attachments, onOpen: item => onOpen(item, scope) }} />
        )}
        {content?.type === 'project' && projectScope && (
          <EmbeddedProject
            project={content.project}
            values={[...projectScope.defaults, ...valuesInProject(embeddedValues, projectScope.path)]}
            onOpen={item => onOpen(item, projectScope)}
            onUpdate={(objectId, value) => onUpdate({
              path: projectScope.path,
              objectId,
              value,
              changedAt: performance.timeOrigin + performance.now(),
            })}
          />
        )}
        {content?.type === 'error' && <p role="alert">{content.message}</p>}
      </div>
    </dialog>
  );
}
