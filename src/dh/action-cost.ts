import type { Hero } from './model';
export type ActionResource = 'Броня' | 'Стресс' | 'Надежда' | 'Здоровье';
export function actionCost(
  values: Hero['values'],
  totals: Hero['values'],
  resource: ActionResource,
  amount: number,
) {
  const current = Number(values[resource] || 0);
  const sign = resource === 'Надежда' || resource === 'Здоровье' ? -1 : 1;
  const next = current + sign * amount;
  return next >= 0 && next <= Number(totals[resource + ' макс.'] || 0)
    ? next
    : undefined;
}
