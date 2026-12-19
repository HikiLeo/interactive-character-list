import { useState } from 'react';
import { signed } from './rules';
import { damageRoll } from './damage-roll';
const die = (sides: number) => 1 + Math.floor(Math.random() * sides);
export function Damage({
  formula,
  feature,
  bonus,
  mastery,
  combo,
  extraD4 = 0,
}: {
  formula: string;
  feature?: string;
  bonus: number;
  mastery: number;
  combo: number;
  extraD4?: number;
}) {
  const [result, show] = useState('');
  const parsed = damageRoll(formula, mastery, feature, die);
  function report(dice: number[], extra: number) {
    show(
      dice.join(' + ') +
        ' ' +
        (extra ? signed(extra) : '') +
        ' = ' +
        dice.reduce((a, b) => a + b, extra),
    );
  }
  return (
    <>
      <div className="row">
        {parsed && (
          <button
            onClick={() =>
              report(
                [
                  ...parsed.roll(),
                  ...Array.from(
                    { length: Math.min(100, Math.max(0, extraD4)) },
                    () => die(4),
                  ),
                ],
                bonus + parsed.flat,
              )
            }
          >
            Урон · {parsed.label}
            {extraD4 > 0 ? ' + ' + extraD4 + 'd4' : ''}
          </button>
        )}
        {combo > 0 && (
          <button
            onClick={() => {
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
      {combo > 0 && (
        <small>
          Для комбо отметьте стресс вручную. Результат прибавьте к урону.
        </small>
      )}
      {result && <strong role="status">{result}</strong>}
    </>
  );
}
