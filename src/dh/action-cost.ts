import type { Hero } from './model';
import type { Rule } from './rules';
export type ActionResource = 'Броня' | 'Стресс' | 'Надежда' | 'Здоровье';
type Recovery = NonNullable<NonNullable<Rule['actions']>[number]['recover']>;
export function actionCost(
  values: Hero['values'],
  totals: Hero['values'],
  resource: ActionResource,
  amount: number,
) {
  if (!Number.isSafeInteger(amount) || amount < 0) return undefined;
  const current = Number(values[resource] || 0);
  if (amount === 0) return current;
  if (resource === 'Броня' && Number(totals['Блокировка брони'] || 0) > 0)
    return undefined;
  const sign = resource === 'Надежда' || resource === 'Здоровье' ? -1 : 1;
  const next = current + sign * amount;
  return next >= 0 && next <= Number(totals[resource + ' макс.'] || 0)
    ? next
    : undefined;
}

export function recoverResource(
  values: Hero['values'],
  totals: Hero['values'],
  recovery: Recovery,
  die: (sides: number) => number,
): Hero['values'] {
  const { resource, amount } = recovery;
  if (recovery.hopeIfClean && Number(values.Стресс || 0) === 0) {
    return recoverResource(values, totals, { resource: 'Надежда', amount: 1 }, die);
  }
  const current = Number(values[resource] || 0);
  const delta = recovery.die ? die(amount) : amount;
  const raising = resource === 'Надежда' || resource === 'Здоровье';
  const next = raising
    ? Math.min(Number(totals[resource + ' макс.'] || 0), current + delta)
    : Math.max(0, current - delta);
  return { ...values, [resource]: String(next) };
}
