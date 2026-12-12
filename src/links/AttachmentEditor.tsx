import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { decodeRaster } from '../import/decodeRaster';
import { exportProject, importProject } from '../storage/JsonSerializer';
import type { ProjectMetadata } from '../storage/ProjectSchema';
import { loadProject, observeProjects } from '../storage/ProjectStorage';
import { attachmentTypes, createAttachment, maxAttachmentBytes, type Attachment } from './Attachment';
import { websiteUrl } from './MarkdownText';

export function AttachmentEditor({ onAdd, onInsert }: {
  onAdd: (attachment: Attachment) => void;
  onInsert: (markdown: string) => void;
}) {
  const [kind, setKind] = useState('website');
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState<ProjectMetadata[]>([]);
  const [projectId, setProjectId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (kind !== 'project') return;
    const subscription = observeProjects().subscribe({
      next: setSaved,
      error: () => setSaved([]),
    });
    return () => subscription.unsubscribe();
  }, [kind]);

  function reset() {
    setName('');
    setContent('');
    setProjectId('');
    setError('');
  }

  async function add(make: () => Attachment | Promise<Attachment>) {
    setBusy(true);
    setError('');
    try {
      const attachment = await make();
      if (mounted.current) {
        onAdd(attachment);
        reset();
      }
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : 'Не удалось добавить вложение.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function pickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    void add(async () => {
      if (file.size > maxAttachmentBytes) throw new Error('Одно вложение может занимать до 32 МиБ.');
      if (kind === 'image') {
        if (!attachmentTypes.image.includes(file.type)) throw new Error('Выберите PNG, JPEG, WebP или GIF.');
        await decodeRaster(file).catch(() => { throw new Error('Не удалось открыть изображение.'); });
        return createAttachment('image', name.trim() || file.name, file);
      }
      if (kind === 'note') return createAttachment('note', name.trim() || file.name, file.slice(0, file.size, 'text/markdown'));
      const blob = file.slice(0, file.size, 'application/json');
      const project = await importProject(blob);
      return createAttachment('project', name.trim() || project.metadata.name, blob);
    });
  }

  function insertWebsite() {
    const url = websiteUrl(content.trim());
    if (!url) {
      setError('Введите полный адрес, начинающийся с https:// или http://.');
      return;
    }
    const label = (name.trim() || url).replace(/[\\[\]]/g, '\\$&');
    onInsert(`[${label}](<${url}>)`);
    reset();
  }

  return (
    <details className="attachment-editor">
      <summary>Добавить ссылку</summary>
      <label>
        Что открыть
        <select value={kind} disabled={busy} onChange={event => {
          setKind(event.currentTarget.value);
          reset();
        }}>
          <option value="website">Сайт</option>
          <option value="image">Изображение</option>
          <option value="project">Другой проект</option>
          <option value="note">Заметка Markdown</option>
        </select>
      </label>
      <label>Текст ссылки<input value={name} onChange={event => setName(event.currentTarget.value)} /></label>
      {kind === 'website' && (
        <>
          <label>Адрес сайта<input type="url" value={content} onChange={event => setContent(event.currentTarget.value)} /></label>
          <button type="button" onClick={insertWebsite}>Вставить ссылку</button>
        </>
      )}
      {kind === 'note' && (
        <>
          <label>Текст заметки<textarea value={content} onChange={event => setContent(event.currentTarget.value)} /></label>
          <button type="button" disabled={busy || !content.trim()} onClick={() => void add(() =>
            createAttachment('note', name.trim() || 'Заметка', new Blob([content], { type: 'text/markdown' })),
          )}>Вложить заметку</button>
        </>
      )}
      {kind === 'project' && saved.length > 0 && (
        <>
          <label>
            Сохранённый проект
            <select value={projectId} disabled={busy} onChange={event => setProjectId(event.currentTarget.value)}>
              <option value="">Выберите проект</option>
              {saved.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy || !projectId} onClick={() => void add(async () => {
            const project = await loadProject(projectId);
            return createAttachment('project', name.trim() || project.metadata.name, await exportProject(project));
          })}>Вложить копию проекта</button>
        </>
      )}
      {kind !== 'website' && (
        <label>
          {kind === 'image' ? 'Файл изображения' : kind === 'note' ? 'Файл Markdown' : 'Файл проекта'}
          <input
            type="file"
            accept={kind === 'image' ? attachmentTypes.image.join(',') : kind === 'note' ? '.md,.markdown,.txt' : '.rpgsheet,.json'}
            disabled={busy}
            onChange={pickFile}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
