import type { Rule } from './rules';

type Action = NonNullable<Rule['actions']>[number];
const pay = (
  label: string,
  instruction: string,
  cost: Action['cost'],
  amount = 1,
  extra: Partial<Action> = {},
): Action => ({ label, instruction, cost, amount, ...extra });
const rule = (
  tags: string[],
  actions: Action[] = [],
  effects: Rule['effects'] = [],
  counter?: Rule['counter'],
): Rule => ({ tags, actions, effects, counter });
const used = (
  label: string,
  reset: 'short' | 'long' | 'session',
): Rule['counter'] => ({ label, reset, max: 1, value: 0 });
const plus = (
  target: string,
  amount: number,
  scale = '',
  condition?: Rule['effects'][number]['condition'],
) => ({ target, amount, scale, condition });
const thresholds = (n: number) =>
  ['Значит. урон', 'Тяж. урон'].map((t) => plus(t, n));
export const subclassPresets: Record<string, Rule> = {
  'subclass/wordsmith-foundation': rule(
    ['Поддержка', 'Социалка'],
    [
      pay(
        'Душа поэта',
        'После подходящего социального броска прибавьте один d4 к результату.',
        'Надежда',
      ),
    ],
    [],
    used('Воодушевляющая речь', 'long'),
  ),
  'subclass/wordsmith-specialization': rule(
    ['Поддержка', 'Социалка'],
    [],
    [],
    used('Красноречивый', 'session'),
  ),
  'subclass/wordsmith-mastery': rule(['Поддержка', 'Социалка']),
  'subclass/troubadour-foundation': rule(['Поддержка', 'Атака', 'Социалка']),
  'subclass/troubadour-specialization': rule(['Поддержка', 'Социалка']),
  'subclass/troubadour-mastery': rule(['Поддержка', 'Социалка']),
  'subclass/warden-of-the-elements-foundation': rule(
    ['Атака', 'Защита', 'Исследование'],
    [
      pay(
        'Воплощение огня',
        'Завершите воплощение при тяжёлом уроне.',
        'Стресс',
        1,
        { mode: 'fire' },
      ),
      pay(
        'Воплощение земли',
        'Пороги увеличиваются на Мастерство. Завершите при тяжёлом уроне.',
        'Стресс',
        1,
        { mode: 'earth' },
      ),
      pay(
        'Воплощение воды',
        'При уроне вплотную учитывайте Стресс других близких противников.',
        'Стресс',
        1,
        { mode: 'water' },
      ),
      pay(
        'Воплощение воздуха',
        'Учитывайте преимущество при подходящем движении.',
        'Стресс',
        1,
        { mode: 'air' },
      ),
    ],
    ['Значит. урон', 'Тяж. урон'].map((t) =>
      plus(t, 1, 'Мастерство', 'mode-earth'),
    ),
  ),
  'subclass/warden-of-the-elements-specialization': rule(
    ['Атака', 'Защита', 'Поддержка'],
    [],
    [],
    used('Стихийная аура', 'short'),
  ),
  'subclass/warden-of-the-elements-mastery': rule(
    ['Защита', 'Атака'],
    [],
    [
      plus('Уклонение', 1, '', 'mode-air'),
      plus('Мастерство урона', 1, '', 'mode-fire'),
    ],
  ),
  'subclass/warden-of-renewal-foundation': rule(
    ['Поддержка'],
    [
      pay(
        'Регенерация для себя',
        'Если вы выбрали себя, очистите d4 Ран. Для союзника оплатите Надежду и примените результат к его листу.',
        'Надежда',
        3,
        { recover: { resource: 'Здоровье', amount: 4, die: true } },
      ),
    ],
    [],
    used('Ясность природы', 'long'),
  ),
  'subclass/warden-of-renewal-specialization': rule(
    ['Поддержка'],
    [
      pay(
        'Защита хранителя',
        'Бросьте d4 для числа подходящих союзников, каждый очищает две Раны.',
        'Надежда',
        2,
        { track: true },
      ),
    ],
    [],
    used('Защита хранителя', 'long'),
  ),
  'subclass/warden-of-renewal-mastery': rule(
    ['Поддержка', 'Реакция'],
    [
      pay(
        'Защитник',
        'В звериной форме сократите на одну количество ран союзника в пределах средней дистанции, если он отмечает не менее двух.',
        'Стресс',
      ),
    ],
  ),
  'subclass/vengeance-foundation': rule(
    ['Защита', 'Реакция'],
    [
      pay(
        'Месть',
        'При попадании противника вплотную он отмечает рану.',
        'Стресс',
        2,
      ),
    ],
    [plus('Стресс макс.', 1)],
  ),
  'subclass/vengeance-specialization': rule(['Атака', 'Реакция']),
  'subclass/vengeance-mastery': rule(
    ['Атака'],
    [
      pay(
        'Назначить заклятого врага',
        'Выберите единственную приоритетную цель до отдыха. При атаке по ней можно менять кости Дуальности местами.',
        'Надежда',
        2,
      ),
    ],
  ),
  'subclass/stalwart-foundation': rule(
    ['Защита', 'Реакция'],
    [
      pay(
        'Железная воля',
        'При физическом уроне отметьте дополнительную броню для снижения тяжести на порог.',
        'Броня',
      ),
    ],
    thresholds(1),
  ),
  'subclass/stalwart-specialization': rule(
    ['Защита', 'Поддержка'],
    [
      pay(
        'Братья по оружию',
        'При уроне близкому союзнику снизьте его тяжесть на один порог.',
        'Броня',
      ),
    ],
    thresholds(2),
  ),
  'subclass/stalwart-mastery': rule(
    ['Защита', 'Поддержка'],
    [
      pay(
        'Верный защитник',
        'Если подходящему союзнику осталось до двух неотмеченных ран, примите его урон на себя.',
        'Стресс',
      ),
    ],
    thresholds(3),
  ),
  'subclass/executioners-guild-foundation': rule(['Атака']),
  'subclass/executioners-guild-specialization': rule(
    ['Атака', 'Защита'],
    [
      pay(
        'Смертельный удар',
        'После тяжёлого урона цель отмечает ещё одну рану.',
        'Стресс',
      ),
    ],
  ),
  'subclass/executioners-guild-mastery': rule(
    ['Атака', 'Реакция'],
    [
      pay(
        'Верный удар',
        'Превратите проваленную атаку в успешную.',
        'Надежда',
        1,
        { track: true },
      ),
    ],
    [],
    used('Верный удар', 'long'),
  ),
  'subclass/poisoners-guild-foundation': rule(
    ['Атака'],
    [
      pay(
        'Токсичные смеси',
        'Добавьте d4 + 1 жетонов яда. Тратьте их при успешных атаках.',
        'Стресс',
      ),
    ],
    [],
    { label: 'Жетоны яда', reset: 'long', max: 99, value: 0 },
  ),
  'subclass/poisoners-guild-specialization': rule(['Атака']),
  'subclass/poisoners-guild-mastery': rule(['Атака', 'Защита']),
  'subclass/order-of-the-lycan-foundation': rule(
    ['Атака', 'Реакция'],
    [
      pay(
        'Гибридная форма',
        'Завершите форму в конце сцены или при полном Стрессе.',
        'Стресс',
        1,
        { mode: 'hybrid' },
      ),
    ],
  ),
  'subclass/order-of-the-lycan-specialization': rule(
    ['Атака', 'Поддержка'],
    [],
    [],
    used('Звериная целеустремлённость', 'short'),
  ),
  'subclass/order-of-the-lycan-mastery': rule(['Атака', 'Поддержка']),
  'subclass/order-of-the-specter-foundation': rule(
    ['Исследование', 'Реакция'],
    [
      pay(
        'Сумрачное упорство',
        'После успеха со Страхом очистите Стресс.',
        'Надежда',
        1,
        { recover: { resource: 'Стресс', amount: 1 } },
      ),
      pay(
        'Ходящий сквозь Вуаль',
        'Переместитесь в пределах средней дистанции сквозь препятствия.',
        'Стресс',
      ),
    ],
  ),
};
