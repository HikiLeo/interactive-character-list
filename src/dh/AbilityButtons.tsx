import { toggle, describe } from './abilities';
import type { Editor, Hero } from './model';
import type { Source } from './rules';

export function AbilityButtons({
  active,
  editor,
  values,
}: {
  active: Source[];
  editor: Editor;
  values: Hero['values'];
}) {
  return (
    <>
      {active.flatMap(
        (s) =>
          s.abilities?.map((a) => {
            const passive = a.duration === 'Постоянно';
            const patch = toggle(editor.hero, s, a.id, values);
            const summary = a.parts.map(describe).join(' · ');
            const cost = a.price ? a.price + ' ' + a.cost : 'Бесплатно';
            return (
              <button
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
              </button>
            );
          }) ?? [],
      )}
    </>
  );
}
