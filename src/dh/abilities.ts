import { z } from 'zod';
import { actionCost, recoverResource } from './action-cost.ts';
import type { Hero } from './model';
import type { Source, Rule } from './rules';

export const timings = [
  'Перед атакой',
  'При попадании',
  'Успех с Надеждой',
  'Успех со Страхом',
  'Критический успех',
  'При промахе',
  'Перед уроном',
  'Защита',
  'Заклинание',
  'В любое время',
] as const;
export const durations = [
  'До конца атаки',
  'До броска',
  'До урона',
  'До отдыха',
  'До долгого отдыха',
  'До отключения',
  'Постоянно',
  'Мгновенно',
] as const;
export const recovery = ['Здоровье', 'Стресс', 'Надежда', 'Броня'] as const;
export const kinds = [
  'Бонус',
  'Кости урона',
  'Преимущество',
  'Помеха',
  'Удвоить урон',
  'Магический урон',
  'Восстановить',
  'Оружие',
  'Подсказка',
] as const;
export const part = z.object({
  kind: z.enum(kinds),
  target: z.string(),
  amount: z.number().int().min(-99).max(99),
  scale: z.string(),
  die: z.enum(['d4', 'd6', 'd8', 'd10', 'd12', 'd20']),
  text: z.string(),
  trait: z.string(),
  range: z.string(),
});
export const ability = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  timing: z.enum(timings),
  duration: z.enum(durations),
  requirement: z.string(),
  cost: z.enum(recovery),
  price: z.number().int().min(0).max(99),
  limit: z.number().int().min(0).max(999),
  reset: z.enum(['short', 'long', 'session']),
  used: z.number().int().nonnegative(),
  active: z.boolean(),
  parts: z.array(part).min(1),
  condition: z.enum([
    'Всегда',
    'Без оружия',
    'С оружием',
    'Без доспеха',
    'В доспехе',
    'Полумрак',
  ]),
});
export type Ability = z.infer<typeof ability>;
export type Part = z.infer<typeof part>;
export const newPart = (kind: Part['kind'] = 'Кости урона'): Part => ({
  kind,
  target: 'Урон',
  amount: 1,
  scale: '',
  die: 'd6',
  text: '',
  trait: 'Сила',
  range: 'Вплотную',
});
export function draft(
  name: string,
  id = crypto.randomUUID() as string,
): Ability {
  return {
    id,
    name,
    timing: 'Перед атакой',
    duration: 'До конца атаки',
    condition: 'Всегда',
    requirement: '',
    cost: 'Стресс',
    price: 0,
    limit: 0,
    reset: 'short',
    used: 0,
    active: false,
    parts: [newPart()],
  };
}
export function describe(p: Part) {
  switch (p.kind) {
    case 'Бонус':
      return (
        p.target +
        ' ' +
        (p.amount > 0 ? '+' : '') +
        p.amount +
        (p.scale ? ' × ' + p.scale : '')
      );
    case 'Кости урона':
      return '+' + p.amount + p.die;
    case 'Восстановить':
      return p.kind + ' · ' + p.target + ' ' + p.amount;
    case 'Оружие':
      return p.text + ' · ' + p.die + ' · ' + p.trait + ' · ' + p.range;
    case 'Подсказка':
      return p.text;
    default:
      return p.kind;
  }
}
export function eligible(
  a: Ability,
  gear: NonNullable<Hero['gear']>,
  dark = false,
) {
  const armor = gear.some((x) => x.active && x.slot === 'armor');
  const armed = gear.some((x) => x.active && x.slot !== 'armor');
  return {
    Всегда: true,
    'Без оружия': !armed,
    'С оружием': armed,
    'В доспехе': armor,
    'Без доспеха': !armor,
    Полумрак: dark,
  }[a.condition];
}
export function running(sources: Source[]) {
  return sources
    .flatMap((s) => s.abilities ?? [])
    .filter((a) => a.active || a.duration === 'Постоянно');
}
export function toggle(
  hero: Hero,
  source: Source,
  id: string,
  totals: Hero['values'],
): Partial<Hero> | undefined {
  const rule = source.rule ?? hero.rules?.[source.id];
  const a = rule?.abilities?.find((x) => x.id === id);
  if (
    !rule ||
    !a ||
    !source.abilities?.some((x) => x.id === id) ||
    a.duration === 'Постоянно'
  )
    return;
  let values = hero.values;
  if (!a.active) {
    if (a.limit && a.used >= a.limit) return;
    const next = actionCost(values, totals, a.cost, a.price);
    if (next === undefined) return;
    if (a.price) values = { ...values, [a.cost]: String(next) };
    for (const p of a.parts) {
      if (p.kind !== 'Восстановить') continue;
      const resource = z.enum(recovery).safeParse(p.target);
      if (!resource.success || p.amount < 1) return;
      values = recoverResource(
        values,
        totals,
        { resource: resource.data, amount: p.amount },
        () => 0,
      );
    }
  }
  const abilities = rule.abilities!.map((x) =>
    x.id !== id
      ? x
      : {
          ...x,
          active: !x.active && x.duration !== 'Мгновенно',
          used: x.used + Number(!x.active && !!x.limit),
        },
  );
  return {
    values,
    rules: { ...hero.rules, [source.id]: { ...rule, abilities } },
  };
}
export function expire(rules: Hero['rules'], event: string, live?: Source[]) {
  if (!rules) return rules;
  const result: Record<string, Rule> = { ...rules };
  for (const [id, rule] of Object.entries(rules)) {
    if (!rule.abilities) continue;
    result[id] = {
      ...rule,
      abilities: rule.abilities.map((a) => {
        const reset =
          a.reset === event || (event === 'long' && a.reset === 'short');
        const end =
          event === a.duration ||
          ((event === 'short' || event === 'long') &&
            (['До конца атаки', 'До броска', 'До урона', 'До отдыха'].includes(
              a.duration,
            ) ||
              (event === 'long' && a.duration === 'До долгого отдыха'))) ||
          (event === 'damage' &&
            ['До конца атаки', 'До урона'].includes(a.duration)) ||
          (live &&
            !live.some(
              (s) => s.id === id && s.abilities?.some((x) => x.id === a.id),
            ));
        return {
          ...a,
          used: reset ? 0 : a.used,
          active: end ? false : a.active,
        };
      }),
    };
  }
  return result;
}
