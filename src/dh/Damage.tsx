import { useState } from 'react';
import { signed } from './rules';
const die = (sides: number) => 1 + Math.floor(Math.random() * sides);
export function Damage({
  formula,
  bonus,
  mastery,
  combo,
}: {
  formula: string;
  bonus: number;
  mastery: number;
  combo: number;
}) {
  const [result, show] = useState('');
  const parsed = /^d(4|6|8|10|12|20)(?:\s*\+\s*(\d+))?$/i.exec(formula);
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
        {parsed && mastery > 0 && mastery <= 100 && (
          <button
            onClick={() =>
              report(
                Array.from({ length: mastery }, () => die(+parsed[1])),
                bonus + Number(parsed[2] || 0),
              )
            }
          >
            Урон · {mastery}d{parsed[1]}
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
