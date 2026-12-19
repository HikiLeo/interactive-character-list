import type { Hero } from './model';
import { comboDie, rankOf } from './rules.ts';
import { remaining } from './history.ts';

export function comboStatus(
  hero: Hero,
  level = Number(hero.values.Уровень || 1),
) {
  const log = hero.advances ?? [];
  const initial = Number(hero.values['Кость комбо на старте'] || 0);
  const rank = rankOf(level);
  const die = comboDie(log, initial);
  const next = comboDie(log, initial + 1);
  const used =
    log.some((a) => a.name === 'Кость комбо' && a.rank === rank) ||
    (initial > 0 &&
      hero.startLevel !== undefined &&
      rank === rankOf(hero.startLevel) &&
      initial >= rank - 1);
  const actual = Number(hero.values.Уровень || 1);
  const available =
    rank > 1 && !used && remaining(hero, level) > 0 && next !== die;
  const hint = available
    ? '1 очко · один раз за ранг'
    : next === die
      ? 'Максимальная кость'
      : used
        ? 'Улучшение этого ранга уже взято.' +
          (rank < 4
            ? ' Следующий ранг с уровня ' + [0, 2, 5, 8][rank] + '.'
            : '')
        : level < actual
          ? 'Выберите уровень со свободным очком.'
          : level === 1
            ? 'Первое улучшение доступно со 2-го уровня.'
            : 'Нет свободных очков.' +
              (level < 10
                ? ' Следующие очки на уровне ' + (level + 1) + '.'
                : '') +
              (log.some((a) => a.level === level && a.cost > 0)
                ? ' Можно отменить один из выборов этого уровня.'
                : '');
  return { die, next, used, available, hint };
}
