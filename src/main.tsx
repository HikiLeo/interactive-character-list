import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { CharacterSheetRenderer } from './canvas/CharacterSheetRenderer';
import { detectContours } from './contours/ContourDetector';
import { ContourPanel, type ContourPreview } from './contours/ContourPanel';
import { ObjectInspector } from './editor/ObjectInspector';
import { RegionPanel } from './editor/RegionPanel';
import { useRegions } from './editor/useRegions';
import { importSheet } from './import/FileImporter';
import type { RasterLayer, SheetDocument } from './import/SheetDocument';
import { PlayerView } from './player/PlayerView';
import { ProjectPanel } from './storage/ProjectPanel';
import type { ProjectState } from './storage/ProjectSnapshot';
import { evaluateFormulas } from './domain/evaluateFormulas';
import { appendMarkdown, attachmentLink, type Attachment } from './links/Attachment';
import { AttachmentDialog, type AttachmentScope } from './links/AttachmentDialog';
import { mergeEmbeddedValues, type EmbeddedValue } from './links/embeddedValues';
import { saveEmbeddedValue } from './storage/ProjectStorage';
import './styles.css';

function App() {
  const [document, setDocument] = useState<{ sheet: SheetDocument; id: string; revision: number }>();
  const [showInteractive, setShowInteractive] = useState(false);
  const [preview, setPreview] = useState<ContourPreview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'editor' | 'player'>('editor');
  const [playerSelection, setPlayerSelection] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [dialogs, setDialogs] = useState<{ attachment: Attachment; scope: AttachmentScope }[]>([]);
  const [embeddedValues, setEmbeddedValues] = useState<EmbeddedValue[]>([]);
  const revision = useRef(0);
  const regions = useRegions();
  const formulas = useMemo(() => evaluateFormulas(regions.objects), [regions.objects]);

  async function openDocument(load: () => Promise<ProjectState>) {
    const request = ++revision.current;
    setError('');
    setLoading(true);
    try {
      const { id, sheet, showInteractive, objects, attachments, embeddedValues } = await load();
      if (request === revision.current) {
        setDocument({ id, sheet, revision: request });
        setShowInteractive(showInteractive);
        findContours(sheet.interactive);
        setPlayerSelection(null);
        setAttachments(attachments);
        setEmbeddedValues(embeddedValues);
        setDialogs([]);
        regions.reset(objects);
      }
    } catch (reason) {
      if (request === revision.current) {
        setError(reason instanceof Error ? reason.message : 'Не удалось прочитать файл.');
      }
    } finally {
      if (request === revision.current) setLoading(false);
    }
  }

  function openFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    void openDocument(async () => ({
      id: crypto.randomUUID(),
      sheet: await importSheet(file),
      showInteractive: false,
      objects: [],
      attachments: [],
      embeddedValues: [],
    }));
  }

  const sheet = document?.sheet;

  function findContours(layer: RasterLayer | undefined) {
    if (!layer) {
      setPreview(null);
      return;
    }
    setError('');
    try {
      setPreview({ candidates: detectContours(layer), selected: null });
    } catch (reason) {
      setPreview(null);
      setError(reason instanceof Error ? reason.message : 'Не удалось распознать контуры.');
    }
  }

  function selectContour(id: number) {
    regions.select(null);
    setPreview(current => current && {
      ...current,
      selected: current.selected === id ? null : id,
    });
  }

  function selectRegion(id: string) {
    regions.select(id);
    setPreview(current => current && { ...current, selected: null });
  }

  function createFromContour() {
    const contour = preview?.candidates.find(candidate => candidate.id === preview.selected);
    if (!contour) return;
    regions.add(contour.points, contour.id);
    setPreview(current => current && { ...current, selected: null });
  }

  const usedContours = new Set(regions.objects.map(object => object.sourceContourId));
  const candidates = preview?.candidates.filter(candidate => !usedContours.has(candidate.id));
  const selectedObject = regions.objects.find(object => object.id === regions.selected);
  const playing = mode === 'player';
  const links = {
    attachments,
    onOpen: (attachment: Attachment) => openAttachment(attachment, { attachments, path: [], defaults: [] }),
  };

  function openAttachment(attachment: Attachment, scope: AttachmentScope) {
    setDialogs(current => current.some(item => item.attachment.id === attachment.id
      && item.scope.path.length === scope.path.length
      && item.scope.path.every((id, index) => id === scope.path[index]))
      ? current
      : [...current, { attachment, scope }]);
  }

  function updateEmbeddedValue(value: EmbeddedValue): Promise<boolean> {
    setEmbeddedValues(current => mergeEmbeddedValues(current, [value]));
    return document ? saveEmbeddedValue(document.id, value) : Promise.resolve(false);
  }

  function addAttachment(id: string, attachment: Attachment) {
    setAttachments(current => [...current, attachment]);
    regions.updateControl(id, control => control.type === 'text'
      ? { ...control, value: appendMarkdown(control.value, attachmentLink(attachment)) }
      : control);
  }

  function activatePlayerRegion(id: string) {
    const object = regions.objects.find(region => region.id === id);
    if (!object) return;
    if (object.control.type === 'toggle') {
      regions.updateControl(id, control => control.type === 'toggle' ? { ...control, value: !control.value } : control);
    } else {
      setPlayerSelection(id);
    }
  }

  return (
    <main className={!playing && selectedObject ? 'app has-inspector' : 'app'}>
      <header className="header">
        <h1>Листы персонажей</h1>
        {sheet && (
          <div className="mode-switch" role="group" aria-label="Режим работы">
            <button type="button" aria-pressed={!playing} disabled={loading} onClick={() => setMode('editor')}>Редактор</button>
            <button type="button" aria-pressed={playing} disabled={loading} onClick={() => {
              if (playing) return;
              setPlayerSelection(null);
              setMode('player');
            }}>Игрок</button>
          </div>
        )}
      </header>
      {playing ? (
        <PlayerView
          objects={regions.objects}
          selected={playerSelection}
          onActivate={activatePlayerRegion}
          onChange={(id, control) => regions.updateControl(id, () => control)}
          formulas={formulas}
          links={links}
        />
      ) : <aside className="sidebar" aria-label="Файл листа">
        <h2>Изображение</h2>
        <label className="file-button">
          Открыть файл
          <input type="file" accept=".png,.jpg,.jpeg,.psd,image/png,image/jpeg,image/vnd.adobe.photoshop" onChange={openFile} />
        </label>
        {loading && <p role="status">Открываем лист…</p>}
        {error && <p role="alert">{error}</p>}
        {sheet && (
          <dl>
            <dt>Файл</dt>
            <dd>{sheet.name}</dd>
            <dt>Размер</dt>
            <dd>{sheet.width} × {sheet.height} пкс</dd>
          </dl>
        )}
        {sheet?.notice && <p role="status">{sheet.notice}</p>}
        {sheet?.interactive && (
          <>
            <label className="layer-option">
              <input type="checkbox" checked={showInteractive} onChange={event => setShowInteractive(event.currentTarget.checked)} />
              Показать слой Interactive
            </label>
            {regions.draft === null && (
              <ContourPanel
                preview={preview && { ...preview, candidates: candidates ?? [] }}
                onDetect={() => findContours(sheet.interactive)}
                onSelect={selectContour}
                onCreateRegion={createFromContour}
              />
            )}
          </>
        )}
        {sheet && (
          <RegionPanel
            objects={regions.objects}
            selected={regions.selected}
            draft={regions.draft}
            onSelect={selectRegion}
            onStart={() => {
              setPreview(current => current && { ...current, selected: null });
              regions.start();
            }}
            onFinish={regions.finish}
            onUndo={regions.undo}
            onCancel={regions.cancel}
          />
        )}
        <ProjectPanel
          project={document && { id: document.id, sheet: document.sheet, objects: regions.objects, showInteractive, attachments, embeddedValues }}
          loading={loading}
          onOpen={openDocument}
        />
      </aside>}
      <section className="workspace" aria-label="Рабочая область">
        {document ? (
          <CharacterSheetRenderer
            key={document.revision}
            sheet={document.sheet}
            showInteractive={!playing && showInteractive}
            candidates={playing ? undefined : candidates}
            selectedContour={preview?.selected}
            onSelectContour={selectContour}
            onDrawPoint={regions.addPoint}
            player={playing ? {
              objects: regions.objects,
              selected: playerSelection,
              onActivate: activatePlayerRegion,
              formulas,
            } : undefined}
            regions={{
              objects: regions.objects,
              selected: regions.selected,
              draft: regions.draft,
              onSelect: selectRegion,
              onVertexMove: (id, index, point) => regions.move(id, index, point, document.sheet),
              selectedVertex: regions.vertex,
              onSelectVertex: regions.selectVertex,
            }}
          />
        ) : (
          <div className="empty">
            <h2>Откройте лист персонажа</h2>
            <p>Выберите изображение PNG, JPEG или PSD.</p>
          </div>
        )}
      </section>
      {!playing && selectedObject && (
        <ObjectInspector
          key={selectedObject.id}
          object={selectedObject}
          formula={formulas.get(selectedObject.id)}
          links={links}
          onAttach={attachment => addAttachment(selectedObject.id, attachment)}
          vertex={regions.vertex}
          onSelectVertex={regions.selectVertex}
          onChange={regions.update}
          onDelete={() => regions.remove(selectedObject.id)}
        />
      )}
      {dialogs.map(({ attachment, scope }, index) => (
        <AttachmentDialog
          key={JSON.stringify([...scope.path, attachment.id])}
          attachment={attachment}
          scope={scope}
          embeddedValues={embeddedValues}
          onOpen={openAttachment}
          onUpdate={updateEmbeddedValue}
          onClose={() => setDialogs(current => current.slice(0, index))}
        />
      ))}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
