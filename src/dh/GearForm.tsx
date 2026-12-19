import { useState } from 'react';
import { Choice } from './Choice';
import { type Item, slots } from './gear';
import { traits } from './model';
export const ranks = ['1', '2', '3', '4'];
export const ranges = [
  'Вплотную',
  'Близко',
  'Средне',
  'Далеко',
  'Очень Далеко',
];
export function GearForm({
  initial,
  save,
  cancel,
}: {
  initial: Item;
  save: (x: Item) => void;
  cancel: () => void;
}) {
  const [item, set] = useState(initial);
  const armor = item.slot === 'armor';
  function field(
    key: Exclude<keyof Item, 'custom' | 'active' | 'image'>,
    label: string,
    options?: string[],
  ) {
    const value = item[key];
    const change = (v: string) => set({ ...item, [key]: v });
    return (
      <label className={key === 'title' ? 'wide' : ''}>
        {label}
        {options ? (
          <Choice
            label={label}
            value={value}
            options={options}
            empty={value ? '' : '—'}
            onChange={change}
          />
        ) : (
          <input
            required
            type={armor && key !== 'title' ? 'number' : 'text'}
            min="0"
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        )}
      </label>
    );
  }
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault();
        save({ ...item, title: item.title.trim(), custom: true });
      }}
    >
      <div className="wide row">
        <button type="button" onClick={cancel}>
          Отмена
        </button>
        <button disabled={!item.title.trim()} className="gold">
          Сохранить
        </button>
      </div>
      <small className="wide">
        {slots[item.slot]} · Свой предмет не обновляется с сайта
      </small>
      {field('title', 'Название')}
      {field('tier', 'Ранг', ranks)}
      {armor ? (
        <>
          {field('score', 'Броня')}
          {field('major', 'Значительный урон')}
          {field('severe', 'Тяжёлый урон')}
          <small className="wide">
            Введите базовые пороги без уровня героя.
          </small>
        </>
      ) : (
        <>
          {field(
            'grip',
            'Хват',
            item.slot === 'off' ? ['Одноручное'] : ['Одноручное', 'Двуручное'],
          )}
          {field('damage', 'Урон')}
          {field('type', 'Тип урона', ['Физический', 'Магический', 'Любой'])}
          {field('trait', 'Характеристика', traits)}
          {field('range', 'Дальность', ranges)}
        </>
      )}
      <label className="wide">
        Особенности
        <textarea
          rows={4}
          value={item.feature}
          onChange={(e) => set({ ...item, feature: e.target.value })}
        />
      </label>
    </form>
  );
}
