import { useState } from 'react';
import { actionCost } from './action-cost';
import type { Hero } from './model';
import type { Rule } from './rules';

type Action = NonNullable<Rule['actions']>[number];

export function CardAction({
  action,
  values,
  unavailable,
  apply,
}: {
  action: Action;
  values: Hero['values'];
  unavailable: boolean;
  apply: (amount: number) => void;
}) {
  const [input, setInput] = useState('1');
  const amount = action.amountLabel ? Number(input) : action.amount ?? 1;
  const sign = action.cost === 'Надежда' || action.cost === 'Здоровье' ? '−' : '+';
  const label = action.label + (amount ? ` · ${action.cost} ${sign}${amount}` : '');

  return (
    <div className="stack">
      <small>{action.instruction}</small>
      {action.amountLabel && (
        <label>
          {action.amountLabel}
          <input
            type="number"
            min={1}
            step={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </label>
      )}
      <button
        disabled={
          unavailable ||
          (!!action.amountLabel && amount < 1) ||
          actionCost(values, values, action.cost, amount) === undefined
        }
        onClick={() => {
          if (confirm(label + '?')) apply(amount);
        }}
      >
        {label}
      </button>
    </div>
  );
}
