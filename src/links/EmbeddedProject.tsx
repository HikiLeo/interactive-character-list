import { useMemo, useRef, useState } from 'react';
import { CharacterSheetRenderer } from '../canvas/CharacterSheetRenderer';
import { evaluateFormulas } from '../domain/evaluateFormulas';
import type { Control } from '../domain/InteractiveObjectManager';
import { PlayerView } from '../player/PlayerView';
import type { ProjectState } from '../storage/ProjectSnapshot';
import type { Attachment } from './Attachment';
import { applyEmbeddedValues, getPlayerValue, type EmbeddedValue } from './embeddedValues';

export function EmbeddedProject({ project, values, onOpen, onUpdate }: {
  project: ProjectState;
  values: EmbeddedValue[];
  onOpen: (attachment: Attachment) => void;
  onUpdate: (objectId: string, value: EmbeddedValue['value']) => Promise<boolean>;
}) {
  const objects = useMemo(() => applyEmbeddedValues(project.objects, values), [project.objects, values]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const lastChange = useRef(0);
  const formulas = useMemo(() => evaluateFormulas(objects), [objects]);

  async function change(id: string, control: Control) {
    const value = getPlayerValue(control);
    if (value === undefined) return;
    const changeId = ++lastChange.current;
    setStatus('Сохраняем значения…');
    try {
      const saved = await onUpdate(id, value);
      if (changeId === lastChange.current) {
        setStatus(saved ? 'Значения сохранены.' : 'Значения сохранятся вместе с основным проектом.');
      }
    } catch {
      if (changeId === lastChange.current) setStatus('Не удалось сохранить значения. Сохраните основной проект.');
    }
  }

  function activate(id: string) {
    const control = objects.find(object => object.id === id)?.control;
    if (control?.type === 'toggle') void change(id, { ...control, value: !control.value });
    else setSelected(id);
  }

  return (
    <div className="embedded-project">
      <div className="embedded-controls">
        <PlayerView
          objects={objects}
          selected={selected}
          formulas={formulas}
          links={{ attachments: project.attachments, onOpen }}
          onActivate={activate}
          onChange={(id, control) => void change(id, control)}
        />
        {status && <p className="embedded-status" role="status">{status}</p>}
      </div>
      <div className="workspace">
        <CharacterSheetRenderer sheet={project.sheet} player={{ objects, selected, formulas, onActivate: activate }} />
      </div>
    </div>
  );
}
