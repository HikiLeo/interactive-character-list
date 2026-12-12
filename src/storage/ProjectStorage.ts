import Dexie, { liveQuery, type Table } from 'dexie';
import { readProjectMetadata, type ProjectMetadata } from './ProjectSchema';
import type { ProjectAssets, ProjectSnapshot } from './ProjectSnapshot';
import { mergeEmbeddedValues, type EmbeddedValue } from '../links/embeddedValues';

class ProjectDatabase extends Dexie {
  projects!: Table<ProjectMetadata, string>;
  assets!: Table<ProjectAssets, string>;

  constructor() {
    super('active-web-list');
    this.version(1).stores({ projects: 'id, updatedAt', assets: 'id' });
  }
}

const db = new ProjectDatabase();

export function observeProjects() {
  return liveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray());
}

export async function saveProject({ metadata, assets }: ProjectSnapshot): Promise<void> {
  await db.transaction('rw', db.projects, db.assets, async () => {
    const previous = await db.assets.get(metadata.id);
    await db.projects.put(metadata);
    await db.assets.put({
      ...assets,
      embeddedValues: mergeEmbeddedValues(previous?.embeddedValues ?? [], assets.embeddedValues ?? []),
    });
  });
}

export async function saveEmbeddedValue(id: string, value: EmbeddedValue): Promise<boolean> {
  return db.transaction('rw', db.assets, async () => {
    const assets = await db.assets.get(id);
    if (!assets?.attachments?.some(attachment => attachment.id === value.path[0] && attachment.kind === 'project')) return false;
    await db.assets.update(id, { embeddedValues: mergeEmbeddedValues(assets.embeddedValues ?? [], [value]) });
    return true;
  });
}

export async function loadProject(id: string): Promise<ProjectSnapshot> {
  const [metadata, assets] = await db.transaction('r', db.projects, db.assets, () =>
    Promise.all([db.projects.get(id), db.assets.get(id)]),
  );
  if (!metadata || !assets) throw new Error('Проект не найден в локальном хранилище.');
  return { metadata: readProjectMetadata(metadata), assets };
}
