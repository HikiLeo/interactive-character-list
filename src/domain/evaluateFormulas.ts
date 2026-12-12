import type { InteractiveObject } from './InteractiveObjectManager';

export type FormulaResult = { value: number } | { error: string };
type Expression = (resolve: (name: string) => number) => number;

const functions = new Map([
  ['окрменьш', Math.floor],
  ['окрбольш', Math.ceil],
  ['окр', Math.round],
  ['floor', Math.floor],
  ['ceil', Math.ceil],
  ['round', Math.round],
]);
const comparisons = new Map<string, (a: number, b: number) => boolean>([
  ['<', (a, b) => a < b], ['<=', (a, b) => a <= b],
  ['>', (a, b) => a > b], ['>=', (a, b) => a >= b],
  ['=', (a, b) => a === b], ['==', (a, b) => a === b],
  ['<>', (a, b) => a !== b], ['!=', (a, b) => a !== b],
]);
const keywords = new Set(['если', 'тогда', 'иначеесли', 'иначе', 'конецесли']);
const identifier = /^[\p{L}_][\p{L}\p{N}_]*$/u;
export const formulaLengthLimit = 512;

function checked(value: number): number {
  if (!Number.isFinite(value)) throw new Error('Результат выходит за диапазон чисел.');
  return value;
}

function compile(source: string): Expression {
  const input = source.trim().replace(/^=/, '').trim();
  if (!input) throw new Error('Введите формулу.');
  if (source.length > formulaLengthLimit) throw new Error(`Формула длиннее ${formulaLengthLimit} символов.`);
  const tokens = input.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|<=|>=|<>|!=|==|\S/gu) ?? [];
  let cursor = 0;

  function expect(token: string) {
    if (tokens[cursor]?.toLowerCase() !== token.toLowerCase()) throw new Error(`Ожидалось «${token}».`);
    cursor++;
  }

  function conditional(): Expression {
    const branches: { condition: Expression; value: Expression }[] = [];
    let previousLeft: Expression | undefined;
    do {
      const { expression, left } = comparison(previousLeft);
      previousLeft = left;
      expect('Тогда');
      branches.push({ condition: expression, value: comparison().expression });
      if (tokens[cursor]?.toLowerCase() !== 'иначеесли') break;
      cursor++;
    } while (true);
    expect('Иначе');
    const fallback = comparison().expression;
    expect('КонецЕсли');
    return resolve => {
      for (const branch of branches) {
        if (branch.condition(resolve) !== 0) return branch.value(resolve);
      }
      return fallback(resolve);
    };
  }

  function operand(): Expression {
    const token = tokens[cursor++];
    const lower = token?.toLowerCase();
    if (lower === 'если') return conditional();
    if (token === '+' || token === '-') {
      const inner = operand();
      return resolve => token === '-' ? -inner(resolve) : inner(resolve);
    }
    if (token === '(') {
      const inner = comparison().expression;
      expect(')');
      return inner;
    }
    if (token && /^(?:\d|\.\d)/.test(token)) {
      const value = checked(Number(token));
      return () => value;
    }
    if (token && identifier.test(token) && lower && !keywords.has(lower)) {
      if (tokens[cursor] === '(') {
        const run = functions.get(lower);
        if (!run) throw new Error(`Неизвестная функция «${token}».`);
        cursor++;
        const inner = comparison().expression;
        expect(')');
        return resolve => run(inner(resolve));
      }
      return resolve => resolve(token);
    }
    throw new Error('Ожидалось число, имя переменной или выражение в скобках.');
  }

  function product(): Expression {
    let result = operand();
    while (tokens[cursor] === '*' || tokens[cursor] === '/') {
      const operator = tokens[cursor++];
      const left = result;
      const right = operand();
      result = resolve => {
        const a = left(resolve);
        const b = right(resolve);
        if (operator === '/' && b === 0) throw new Error('Деление на ноль.');
        return checked(operator === '*' ? a * b : a / b);
      };
    }
    return result;
  }

  function sum(): Expression {
    let result = product();
    while (tokens[cursor] === '+' || tokens[cursor] === '-') {
      const operator = tokens[cursor++];
      const left = result;
      const right = product();
      result = resolve => checked(operator === '+' ? left(resolve) + right(resolve) : left(resolve) - right(resolve));
    }
    return result;
  }

  function comparison(previousLeft?: Expression): { expression: Expression; left?: Expression } {
    const shorthand = comparisons.has(tokens[cursor]);
    if (shorthand && !previousLeft) throw new Error('В начале сравнения укажите число или переменную.');
    const left = shorthand && previousLeft ? previousLeft : sum();
    const compare = comparisons.get(tokens[cursor]);
    if (!compare) return { expression: left };
    cursor++;
    const right = sum();
    return { left, expression: resolve => compare(left(resolve), right(resolve)) ? 1 : 0 };
  }

  const { expression } = comparison();
  if (cursor < tokens.length) throw new Error(`Неожиданный символ «${tokens[cursor]}».`);
  return expression;
}

class PendingReference {
  readonly id: string;

  constructor(id: string) {
    this.id = id;
  }
}

export function evaluateFormulas(objects: InteractiveObject[]): Map<string, FormulaResult> {
  const results = new Map<string, FormulaResult>();
  const variables = new Map<string, InteractiveObject | null>();
  const pending = new Map<string, Expression>();
  const active = new Set<string>();

  for (const object of objects) {
    const name = object.variable.trim();
    if (name) variables.set(name, variables.has(name) ? null : object);
    if (object.control.type !== 'formula') continue;
    try {
      pending.set(object.id, compile(object.control.expression));
    } catch (reason) {
      results.set(object.id, { error: errorMessage(reason) });
    }
  }

  function resolve(name: string): number {
    const object = variables.get(name);
    if (object === null) throw new Error(`Имя «${name}» используют несколько полей.`);
    if (!object) throw new Error(`Переменная «${name}» не найдена.`);
    const { control } = object;
    if (control.type === 'number' || control.type === 'counter') return control.value;
    if (control.type === 'toggle') return control.value ? 1 : 0;
    if (control.type !== 'formula') throw new Error(`Поле «${name}» не числовое и не является переключателем.`);
    const result = results.get(object.id);
    if (!result) {
      if (active.has(object.id)) throw new Error('Циклическая ссылка между формулами.');
      throw new PendingReference(object.id);
    }
    if ('error' in result) throw new Error(result.error);
    return result.value;
  }

  for (const start of pending.keys()) {
    if (results.has(start)) continue;
    const stack = [start];
    active.add(start);
    while (stack.length) {
      const id = stack[stack.length - 1];
      try {
        const expression = pending.get(id);
        if (!expression) throw new Error('Формула не найдена.');
        results.set(id, { value: expression(resolve) });
      } catch (reason) {
        if (reason instanceof PendingReference) {
          stack.push(reason.id);
          active.add(reason.id);
          continue;
        }
        results.set(id, { error: errorMessage(reason) });
      }
      active.delete(id);
      stack.pop();
    }
  }
  return results;
}

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : 'Не удалось вычислить формулу.';
}

export function displayFormula(result: FormulaResult | undefined): string {
  return result && 'value' in result ? String(result.value) : '—';
}
