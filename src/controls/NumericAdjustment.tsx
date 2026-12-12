import { useState } from 'react';

export function NumericAdjustment({ onAdjust, atMin, atMax }: {
  onAdjust: (delta: number) => void;
  atMin: boolean;
  atMax: boolean;
}) {
  const [amount, setAmount] = useState('1');
  const number = Number(amount);
  const valid = Number.isFinite(number) && number > 0;
  return (
    <div className="numeric-adjustment">
      <label>
        На сколько изменить
        <input type="number" step="any" min="0" value={amount} onChange={event => setAmount(event.currentTarget.value)} />
      </label>
      <div className="counter-actions">
        <button type="button" aria-label="Уменьшить значение" disabled={!valid || atMin} onClick={() => onAdjust(-number)}>−</button>
        <button type="button" aria-label="Увеличить значение" disabled={!valid || atMax} onClick={() => onAdjust(number)}>+</button>
      </div>
    </div>
  );
}
