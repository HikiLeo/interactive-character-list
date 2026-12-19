import type { Part } from './abilities';
import { useState } from 'react';
import { signed } from './rules';
import { damageRoll, damageTotal, groupDice } from './damage-roll';
const die = (sides: number) => 1 + Math.floor(Math.random() * sides);
export function Damage({
  parts,
  formula,
  feature,
  bonus,
  mastery,
  combo,
  extraD4 = 0,
  hybridDie = 0,
  canRerollLow = false,
  smite = false,
  consume,
}: {
  parts: Part[];
  formula: string;
  feature?: string;
  bonus: number;
  mastery: number;
  combo: number;
  extraD4?: number;
  hybridDie?: number;
  canRerollLow?: boolean;
  smite?: boolean;
  consume?: () => void;
}) {
  const extraDice = parts.filter((p) => p.kind === 'Кости урона');
  const doubled = smite || parts.some((p) => p.kind === 'Удвоить урон');
  const magic = smite || parts.some((p) => p.kind === 'Магический урон');
  const [result, show] = useState('');
  const [reroll, allowReroll] = useState(false);
  const parsed = damageRoll(
    formula,
    mastery,
    feature,
    die,
    canRerollLow && reroll,
  );
  function report(dice: number[], extra: number) {
    show(
      dice.join(' + ') +
        ' ' +
        (extra ? signed(extra) : '') +
        ' = ' +
        damageTotal(dice, extra),
    );
  }
  return (
    <>
      {canRerollLow && (
        <button aria-pressed={reroll} onClick={() => allowReroll(!reroll)}>
          Перебросить 1 и 2
        </button>
      )}
      <div className="battleDamage">
        {parsed && (
          <button
            onClick={() => {
              const dice = [
                ...parsed.roll(),
                ...extraDice.flatMap((p) =>
                  Array.from({ length: p.amount }, () =>
                    die(Number(p.die.slice(1))),
                  ),
                ),
                ...(hybridDie ? [die(hybridDie)] : []),
                ...Array.from(
                  { length: Math.min(100, Math.max(0, extraD4)) },
                  () => die(4),
                ),
              ];
              if (doubled) {
                const flat = bonus + parsed.flat;
                show(
                  damageTotal(dice, flat) +
                    ' × 2 = ' +
                    damageTotal(dice, flat, true) +
                    (magic ? ' · Магический урон' : ''),
                );
              } else report(dice, bonus + parsed.flat);
              consume?.();
            }}
          >
            <span>Урон</span>
            <b>
              {groupDice(parsed.label, extraDice, extraD4, hybridDie)}
              {bonus + parsed.flat ? ' ' + signed(bonus + parsed.flat) : ''}
              {doubled ? ' × 2 (весь урон)' : ''}
              {magic ? ' · Магический' : ''}
            </b>
          </button>
        )}
        {parsed && (
          <button
            aria-label="Урон брошен вручную"
            onClick={() => {
              show('Урон брошен вручную');
              consume?.();
            }}
          >
            Вручную
          </button>
        )}
        {combo > 0 && (
          <button
            title="Отметьте стресс вручную и прибавьте результат к урону"
            onClick={() => {
              if (
                !confirm(
                  'Комбо · отметьте 1 стресс вручную. Прибавьте результат к урону. Бросить?',
                )
              )
                return;
              const dice = [die(combo)];
              do {
                dice.push(die(combo));
              } while (dice.at(-1)! >= dice.at(-2)!);
              report(dice, 0);
            }}
          >
            Комбо · d{combo}
          </button>
        )}
      </div>

      {result && <strong role="status">{result}</strong>}
    </>
  );
}
