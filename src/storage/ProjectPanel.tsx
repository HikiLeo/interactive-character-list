import { useEffect, useState, type ChangeEvent } from 'react';
import { exportProject, importProject } from './JsonSerializer';
import type { ProjectMetadata } from './ProjectSchema';
import { captureProject, restoreProject, type ProjectState } from './ProjectSnapshot';
import { loadProject, observeProjects, saveProject } from './ProjectStorage';

interface Props {
  project: ProjectState | undefined;
  loading: boolean;
  onOpen: (load: () => Promise<ProjectState>) => Promise<void>;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*]/g, '_') || 'project'}.rpgsheet`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ProjectPanel({ project, loading, onOpen }: Props) {
  const [saved, setSaved] = useState<ProjectMetadata[]>([]);
  const [storageError, setStorageError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const subscription = observeProjects().subscribe({
      next: setSaved,
      error: () => setStorageError(true),
    });
    return () => subscription.unsubscribe();
  }, []);

  async function write(action: 'save' | 'export') {
    if (!project || busy || loading) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const snapshot = await captureProject(project);
      if (action === 'save') {
        await saveProject(snapshot);
        setMessage('Проект сохранён в браузере.');
      } else {
        download(await exportProject(snapshot), project.sheet.name);
        setMessage('Файл проекта подготовлен.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось сохранить проект.');
    } finally {
      setBusy(false);
    }
  }

  function open(load: () => Promise<ProjectState>) {
    setMessage('');
    setError('');
    void onOpen(load);
  }

  function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) open(async () => restoreProject(await importProject(file)));
  }

  return (
    <section className="project-panel" aria-label="Проекты">
      <h2>Проекты</h2>
      <div className="project-actions">
        {project && (
          <>
            <button type="button" disabled={busy || loading || storageError} onClick={() => void write('save')}>Сохранить проект</button>
            <button type="button" disabled={busy || loading} onClick={() => void write('export')}>Экспортировать проект</button>
          </>
        )}
        <label className="file-button">
          Импортировать проект
          <input type="file" accept=".rpgsheet,.json,application/json" disabled={busy || loading} onChange={readFile} />
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {storageError && <p role="alert">Локальное хранилище браузера недоступно.</p>}
      {!!saved.length && (
        <ul className="contour-list" aria-label="Сохранённые проекты">
          {saved.map(({ id, name, updatedAt }) => (
            <li key={id}>
              <button
                type="button"
                disabled={busy || loading}
                onClick={() => open(async () => restoreProject(await loadProject(id)))}
              >
                {name}
                <time dateTime={new Date(updatedAt).toISOString()}>{new Date(updatedAt).toLocaleString('ru')}</time>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
