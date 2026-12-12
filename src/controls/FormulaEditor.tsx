import { formulaLengthLimit } from '../domain/evaluateFormulas';

const examples = [
  { name: 'Модификатор характеристики', expression: 'ОкрМеньш((Сила - 10) / 2)' },
  { name: 'Спасбросок с переключателем', expression: 'Если ЕстьСпасСилы Тогда МодСилы + МодМастерства Иначе МодСилы КонецЕсли' },
  { name: 'Бонус по уровню', expression: 'Если Уровень < 3 Тогда 2 ИначеЕсли Уровень < 6 Тогда 3 ИначеЕсли < 9 Тогда 4 Иначе 5 КонецЕсли' },
];

export function FormulaEditor({ value, onChange }: { value: string; onChange: (expression: string) => void }) {
  return (
    <>
      <label>
        Формула
        <textarea
          value={value}
          maxLength={formulaLengthLimit}
          rows={3}
          placeholder={examples[0].expression}
          onChange={event => onChange(event.currentTarget.value)}
        />
      </label>
      <details className="formula-help">
        <summary>Функции и примеры</summary>
        <dl>
          <dt><code>ОкрБольш(число)</code></dt><dd>Округляет вверх.</dd>
          <dt><code>ОкрМеньш(число)</code></dt><dd>Округляет вниз.</dd>
          <dt><code>Окр(число)</code></dt><dd>Округляет до ближайшего целого.</dd>
        </dl>
        <p>Используй имена переменных с листа. Переключатель подходит для условия напрямую. Числа можно сравнивать через <code>{'<, <=, >, >=, =, <>'}</code>.</p>
        <p>После <code>ИначеЕсли</code> можно начать сразу со знака сравнения. Слева подставится выражение из предыдущего сравнения.</p>
        <ul>
          {examples.map(example => (
            <li key={example.name}>
              <strong>{example.name}</strong>
              <code>{example.expression}</code>
              <button type="button" onClick={() => onChange(example.expression)}>Подставить пример</button>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
