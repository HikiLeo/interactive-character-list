import { toggle, describe } from './abilities';
import type { Editor, Hero } from './model';
import type { Source } from './rules';

export function AbilityButtons({
  phase,
  active,
  editor,
  values,
}: {
  phase?: 'before' | 'hit';
  active: Source[];
  editor: Editor;
  values: Hero['values'];
}) {
  return (
    <>
      {active.flatMap(
        (s) =>
          s.abilities?.map((a) => {
            const hit = [
              'При попадании',
              'Успех с Надеждой',
              'Успех со Страхом',
              'Критический успех',
              'Перед уроном',
            ].includes(a.timing);
            if (
              phase &&
              (a.duration === 'Постоянно' ||
                (phase === 'before' ? a.timing !== 'Перед атакой' : !hit))
            )
              return null;
            const passive = a.duration === 'Постоянно';
            const patch = toggle(editor.hero, s, a.id, values);
            const summary = a.parts.map(describe).join(' · ');
            const cost = a.price ? a.price + ' ' + a.cost : 'Бесплатно';
            return (
              <button
                className={phase ? 'quickAbility' : 'fullAbility'}
                title={[a.timing, a.requirement, summary, cost]
                  .filter(Boolean)
                  .join(' · ')}
                key={s.id + '/' + a.id}
                disabled={!patch && !passive}
                aria-pressed={passive || a.active}
                onClick={() => {
                  if (
                    patch &&
                    (a.active ||
                      confirm(
                        [
                          a.name,
                          a.timing,
                          a.requirement,
                          summary,
                          cost,
                          'Применить?',
                        ]
                          .filter(Boolean)
                          .join('\n'),
                      ))
                  )
                    editor.update(patch);
                }}
              >
                {phase ? (
                  <>
                    {a.active ? '✓ ' : ''}
                    {a.name}
                    <small>
                      {a.active
                        ? 'Завершить'
                        : !patch
                          ? a.limit && a.used >= a.limit
                            ? 'Лимит'
                            : 'Нет ресурса'
                          : a.price
                            ? cost
                            : a.timing === 'Успех с Надеждой'
                              ? 'С Надеждой'
                              : summary}
                    </small>
                  </>
                ) : (
                  <>
                    {a.active ? 'Завершить · ' : ''}
                    {a.name} · {passive || a.active ? a.duration : a.timing}
                    <small>{summary}</small>
                    <small>
                      {[
                        s.title !== a.name ? s.title : '',
                        a.requirement,
                        passive || a.active ? '' : cost,
                        a.limit ? a.used + '/' + a.limit : '',
                        !patch && !passive
                          ? a.limit && a.used >= a.limit
                            ? 'Лимит исчерпан'
                            : 'Недостаточно ресурса'
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </>
                )}
              </button>
            );
          }) ?? [],
      )}
    </>
  );
}
