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

Object.assign(subclassPresets, {
  'subclass/order-of-the-specter-specialization': rule([
    'Атака',
    'Исследование',
  ]),
  'subclass/order-of-the-specter-mastery': rule(
    ['Защита', 'Реакция'],
    [
      pay(
        'Спектральная форма',
        'При последней ране замените её отметкой Стресса. Учитывайте сопротивление и особые правила формы.',
        'Стресс',
        1,
        { track: true },
      ),
    ],
    [],
    used('Спектральная форма', 'long'),
  ),
  'subclass/order-of-the-mutant-foundation': rule(
    ['Защита', 'Исследование'],
    [
      pay(
        'Проворство',
        'Только при соответствующем мутагене снимите Обездвиживание или Уязвимость.',
        'Стресс',
      ),
    ],
  ),
  'subclass/order-of-the-mutant-specialization': rule(
    ['Защита', 'Реакция'],
    [
      pay(
        'Стальные нервы',
        'С подходящим мутагеном замените отметку Стресса тратой Надежды.',
        'Надежда',
        2,
      ),
    ],
  ),
  'subclass/order-of-the-mutant-mastery': rule(['Атака', 'Исследование']),
  'subclass/playtest-martial-artist-foundation': rule(
    ['Атака', 'Защита'],
    [],
    [],
    { label: 'Концентрация', max: 6, value: 0, reset: 'short' },
  ),
  'subclass/playtest-martial-artist-specialization': rule([
    'Атака',
    'Защита',
    'Реакция',
  ]),
  'subclass/playtest-martial-artist-mastery': rule(
    ['Атака', 'Исследование'],
    [],
    [],
    used('Преодоление пределов', 'short'),
  ),
  'subclass/playtest-juggernaut-foundation': rule(
    ['Атака', 'Защита'],
    [
      pay(
        'Сокрушение',
        'После попадания выберите отметку Стресса цели или отбрасывание.',
        'Надежда',
      ),
    ],
    [plus('Тяж. урон', 3)],
  ),
  'subclass/playtest-juggernaut-specialization': rule(
    ['Атака', 'Реакция'],
    [
      pay(
        'Окружен',
        'При атаке вплотную повторите расход за каждую дополнительную цель.',
        'Надежда',
      ),
      pay(
        'Око за око',
        'Если противник вплотную нанёс раны, нанесите ему столько же ран.',
        'Стресс',
        1,
        { track: true },
      ),
    ],
    [],
    used('Око за око', 'short'),
  ),
  'subclass/playtest-juggernaut-mastery': rule(['Атака', 'Защита', 'Реакция']),
  'subclass/theurgy-foundation': {
    ...rule(['Атака', 'Социалка']),
    linkedItems: ['Призываемый ангел'],
  },
  'subclass/theurgy-specialization': {
    ...rule(['Атака', 'Поддержка']),
    linkedItems: ['Призываемый архангел'],
  },
  'subclass/theurgy-mastery': {
    ...rule(['Атака', 'Поддержка']),
    linkedItems: ['Проявление божества'],
  },
  'subclass/necromancy-foundation': {
    ...rule(['Атака', 'Исследование']),
    linkedItems: ['Шаркающий труп'],
  },
  'subclass/necromancy-specialization': {
    ...rule(['Атака', 'Защита']),
    linkedItems: ['Призываемый призрак'],
  },
  'subclass/necromancy-mastery': {
    ...rule(['Атака', 'Защита', 'Реакция']),
    linkedItems: ['Рыцарь смерти'],
  },
  'subclass/playtest-pact-of-the-endless-foundation': rule(
    ['Защита', 'Социалка'],
    [],
    [],
    used('Объятия вечности', 'short'),
  ),
  'subclass/playtest-pact-of-the-endless-specialization': rule(
    ['Защита', 'Реакция'],
    [],
    [],
    used('Отвод урона', 'short'),
  ),
  'subclass/playtest-pact-of-the-endless-mastery': rule(
    ['Защита', 'Реакция'],
    [],
    [],
    used('Тёмная эгида', 'long'),
  ),
  'subclass/playtest-pact-of-the-wraithful-foundation': rule([
    'Атака',
    'Реакция',
  ]),
  'subclass/playtest-pact-of-the-wraithful-specialization': rule([
    'Атака',
    'Исследование',
  ]),
  'subclass/playtest-pact-of-the-wraithful-mastery': rule(
    ['Атака', 'Реакция'],
    [],
    [],
    used('Неземная ярость', 'short'),
  ),
  'subclass/beastbound-foundation': {
    ...rule(['Атака', 'Поддержка', 'Исследование']),
    linkedItems: ['Компаньон следопыта'],
  },
  'subclass/beastbound-specialization': rule(['Защита', 'Реакция']),
  'subclass/beastbound-mastery': rule(
    ['Защита', 'Реакция'],
    [],
    [],
    used('Верный друг', 'long'),
  ),
  'subclass/wayfinder-foundation': rule(
    ['Атака', 'Исследование'],
    [
      pay(
        'Безжалостный хищник',
        'Прибавьте 1 к Мастерству для текущего броска урона.',
        'Стресс',
      ),
    ],
  ),
  'subclass/wayfinder-specialization': rule(['Защита', 'Реакция']),
  'subclass/wayfinder-mastery': rule(
    ['Атака'],
    [
      pay(
        'Высший хищник',
        'Перед атакой отмеченной цели. При попадании Мастер удаляет Страх из запаса.',
        'Надежда',
      ),
    ],
  ),
  'subclass/nightwalker-foundation': rule(
    ['Исследование', 'Атака'],
    [
      pay(
        'Ступающий по теням',
        'Из тени перенеситесь в другую тень в пределах дальности способности.',
        'Стресс',
      ),
    ],
  ),
  'subclass/nightwalker-specialization': rule(['Атака', 'Исследование']),
  'subclass/nightwalker-mastery': rule(
    ['Защита', 'Исследование'],
    [
      pay(
        'Исчезновение',
        'Получите маскировку и проверьте ограничения её применения.',
        'Стресс',
      ),
    ],
    [plus('Уклонение', 1)],
  ),
  'subclass/syndicate-foundation': rule(['Социалка', 'Исследование']),
  'subclass/syndicate-specialization': rule(
    ['Социалка', 'Поддержка'],
    [],
    [],
    used('Контакты повсюду', 'session'),
  ),
  'subclass/syndicate-mastery': rule(['Социалка', 'Поддержка', 'Защита']),
  'subclass/divine-wielder-foundation': rule(
    ['Атака', 'Поддержка'],
    [
      pay(
        'Добавить цель духовного оружия',
        'Выберите дополнительного противника в пределах досягаемости исходной атаки.',
        'Стресс',
      ),
    ],
    [],
    used('Касание Милости', 'long'),
  ),
  'subclass/divine-wielder-specialization': rule(['Атака', 'Поддержка']),
  'subclass/divine-wielder-mastery': rule(['Атака']),
  'subclass/winged-sentinel-foundation': rule(
    ['Атака', 'Поддержка', 'Исследование'],
    [
      pay(
        'Поднять союзника',
        'В полёте поднимите согласное существо подходящего размера.',
        'Стресс',
      ),
      pay(
        'Крылья света',
        'В полёте при попадании добавьте d8, либо d12 с мастерством подкласса.',
        'Надежда',
      ),
    ],
  ),
  'subclass/winged-sentinel-specialization': rule(['Социалка', 'Поддержка']),
  'subclass/winged-sentinel-mastery': rule(
    ['Атака', 'Защита'],
    [],
    [plus('Тяж. урон', 4)],
  ),
  'subclass/primal-origin-foundation': rule(
    ['Атака', 'Поддержка'],
    [
      pay(
        'Манипуляция магией',
        'После заклинания или магической атаки выберите одну модификацию.',
        'Стресс',
      ),
    ],
  ),
  'subclass/primal-origin-specialization': rule(
    ['Поддержка', 'Реакция'],
    [],
    [],
    used('Зачарованная подмога', 'long'),
  ),
  'subclass/primal-origin-mastery': rule(
    ['Атака'],
    [
      pay(
        'Получить заряд',
        'Отметьте, что вы заряжены до подходящего применения.',
        'Надежда',
        2,
      ),
    ],
  ),
  'subclass/elemental-origin-foundation': rule(
    ['Атака', 'Исследование'],
    [
      pay(
        'Опора на стихию',
        'Опишите, как выбранная стихия помогает в действии.',
        'Надежда',
      ),
    ],
  ),
  'subclass/elemental-origin-specialization': rule(
    ['Защита', 'Реакция'],
    [
      pay(
        'Естественное уклонение',
        'После успешной атаки против вас бросьте d6 к уклонению от неё.',
        'Стресс',
      ),
    ],
  ),
  'subclass/elemental-origin-mastery': rule(
    ['Атака', 'Защита'],
    [],
    [],
    used('Трансцендентность', 'long'),
  ),
  'subclass/call-of-the-brave-foundation': rule(
    ['Атака', 'Поддержка'],
    [],
    [],
    used('Боевой ритуал', 'long'),
  ),
  'subclass/call-of-the-brave-specialization': rule(['Реакция', 'Защита']),
  'subclass/call-of-the-brave-mastery': rule(['Поддержка', 'Атака']),
  'subclass/call-of-the-slayer-foundation': rule(['Атака']),
  'subclass/call-of-the-slayer-specialization': rule(
    ['Атака'],
    [
      pay(
        'Специалист по оружию',
        'После попадания прибавьте одну кость урона оружия второй руки.',
        'Надежда',
      ),
    ],
    [],
    used('Истребление', 'long'),
  ),
  'subclass/call-of-the-slayer-mastery': rule(['Поддержка', 'Атака']),
  'subclass/moon-foundation': rule(['Социалка', 'Защита']),
  'subclass/moon-specialization': rule(
    ['Атака', 'Поддержка'],
    [],
    [],
    used('Лунный луч', 'session'),
  ),
  'subclass/moon-mastery': rule(['Атака', 'Защита']),
  'subclass/hedge-foundation': {
    ...rule(
      ['Поддержка', 'Защита'],
      [],
      [],
      used('Зачарованный талисман', 'short'),
    ),
    linkedItems: ['Зачарованный талисман'],
  },
  'subclass/hedge-specialization': rule(
    ['Исследование', 'Социалка'],
    [
      pay(
        'Хождение между мирами',
        'При успешном броске в момент спокойствия перейдите к общению с духами.',
        'Стресс',
        1,
        { track: true },
      ),
    ],
    [],
    used('Хождение между мирами', 'short'),
  ),
  'subclass/hedge-mastery': rule(
    ['Защита', 'Атака', 'Поддержка'],
    [],
    [],
    used('Круг силы', 'short'),
  ),
  'subclass/school-of-knowledge-foundation': rule(
    ['Исследование', 'Поддержка'],
    [
      pay(
        'Адепт',
        'Вместо Надежды отметьте Стресс и удвойте модификатор Опыта для броска.',
        'Стресс',
      ),
    ],
  ),
  'subclass/school-of-knowledge-specialization': rule(
    ['Исследование', 'Поддержка'],
    [],
    [],
    used('Идеальная память', 'short'),
  ),
  'subclass/school-of-knowledge-mastery': rule(['Исследование', 'Поддержка']),
  'subclass/school-of-war-foundation': rule(
    ['Атака', 'Защита'],
    [],
    [plus('Здоровье макс.', 1)],
  ),
  'subclass/school-of-war-specialization': rule(
    ['Атака', 'Защита'],
    [],
    [plus('Уклонение', 1, 'Мастерство', 'hope-two')],
  ),
  'subclass/school-of-war-mastery': rule(
    ['Атака'],
    [
      pay(
        'Крепнет в хаосе',
        'После успешной атаки и урона цель отмечает дополнительную рану.',
        'Стресс',
      ),
    ],
  ),
} satisfies Record<string, Rule>);
