import { useId, useState } from 'react';
import { setNumericLimit, setNumericValue, type Control } from '../domain/InteractiveObjectManager';
import { displayFormula, formulaLengthLimit, type FormulaResult } from '../domain/evaluateFormulas';
import { NumericAdjustment } from './NumericAdjustment';
import { MarkdownText, type LinkContext } from '../links/MarkdownText';
import { appendMarkdown, type Attachment } from '../links/Attachment';
import { AttachmentEditor } from '../links/AttachmentEditor';
import { MarkdownLinkList } from '../links/MarkdownLinkList';

function NumberField({ label, value, onCommit }: {
  label: string;
  value: number | null;
  onCommit: (value: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label>
      {label}
      <input
        type="number"
        step="any"
        value={draft ?? value ?? ''}
        onChange={event => setDraft(event.currentTarget.value)}
        onBlur={event => {
          const field = event.currentTarget;
          if (!field.validity.badInput) onCommit(field.value === '' ? null : field.valueAsNumber);
          setDraft(null);
        }}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
    </label>
  );
}

export function ControlFields({ control, onChange, editLimits = false, formula, links, onAttach }: {
  control: Control;
  onChange: (value: Control) => void;
  editLimits?: boolean;
  formula?: FormulaResult;
  links: LinkContext;
  onAttach?: (attachment: Attachment) => void;
}) {
  const textId = useId();
  if (control.type === 'toggle') {
    return (
      <label className="layer-option">
        <input type="checkbox" checked={control.value} onChange={event => onChange({ ...control, value: event.target.checked })} />
        Активен
      </label>
    );
  }
  if (control.type === 'text') {
    return (
      <>
        <label>
          Текст на листе
          <input value={control.label} onChange={event => onChange({ ...control, label: event.target.value })} />
        </label>
        {onAttach && (
          <>
            <div className="text-value">
              <label htmlFor={textId}>Описание и ссылки</label>
              <textarea id={textId} value={control.value} onChange={event => onChange({ ...control, value: event.target.value })} />
            </div>
            <AttachmentEditor
              onAdd={onAttach}
              onInsert={markdown => onChange({ ...control, value: appendMarkdown(control.value, markdown) })}
            />
            <MarkdownLinkList value={control.value} onChange={value => onChange({ ...control, value })} />
          </>
        )}
        {control.value.trim() && <MarkdownText text={control.value} links={links} />}
      </>
    );
  }
  if (control.type === 'formula') {
    return (
      <>
        {editLimits && (
          <label>
            Формула
            <input
              value={control.expression}
              maxLength={formulaLengthLimit}
              placeholder="floor((str - 10) / 2)"
              onChange={event => onChange({ ...control, expression: event.currentTarget.value })}
            />
          </label>
        )}
        <div className="formula-result">
          Результат: <output>{displayFormula(formula)}</output>
          {formula && 'error' in formula && <p>{formula.error}</p>}
        </div>
      </>
    );
  }

  const step = (amount: number) => onChange(setNumericValue(control, control.value + amount));
  return (
    <>
      <NumberField label="Значение" value={control.value} onCommit={value => {
        if (value !== null) onChange(setNumericValue(control, value));
      }} />
      <NumericAdjustment onAdjust={step} atMin={control.value === control.min} atMax={control.value === control.max} />
      {editLimits && (
        <>
          <NumberField label="Минимум" value={control.min} onCommit={value => onChange(setNumericLimit(control, 'min', value))} />
          <NumberField label="Максимум" value={control.max} onCommit={value => onChange(setNumericLimit(control, 'max', value))} />
        </>
      )}
    </>
  );
}
