import type { InteractiveObject } from './InteractiveObjectManager';

export type FormulaResult = { value: number } | { error: string };
type Expression = (resolve: (name: string) => number) => number;

const functions = new Map([
  ['floor', Math.floor],
  ['ceil', Math.ceil],
  ['round', Math.round],
]);
const identifier = /^[\p{L}_][\p{L}\p{N}_]*$/u;
export const formulaLengthLimit = 512;

function checked(value: number): number {
  if (!Number.isFinite(value)) throw new Error('Результат выходит за диапазон чисел.');
  return value;
}

function compile(source: string): { expression: Expression; references: Set<string> } {
  const input = source.trim().replace(/^=/, '').trim();
  if (!input) throw new Error('Введите формулу.');
  if (source.length > formulaLengthLimit) throw new Error(`Формула длиннее ${formulaLengthLimit} символов.`);
  const tokens = input.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|\S/gu) ?? [];
  const references = new Set<string>();
  let cursor = 0;

  function expect(token: string) {
    if (tokens[cursor] !== token) throw new Error(`Ожидалось «${token}».`);
    cursor++;
  }

  function operand(): Expression {
    const token = tokens[cursor++];
    if (token === '+' || token === '-') {
      const inner = operand();
      return resolve => token === '-' ? -inner(resolve) : inner(resolve);
    }
    if (token === '(') {
      const inner = sum();
      expect(')');
      return inner;
    }
    if (token && /^(?:\d|\.\d)/.test(token)) {
      const value = checked(Number(token));
      return () => value;
    }
    if (token && identifier.test(token)) {
      if (tokens[cursor] === '(') {
        const run = functions.get(token);
        if (!run) throw new Error(`Неизвестная функция «${token}».`);
        cursor++;
        const inner = sum();
        expect(')');
        return resolve => run(inner(resolve));
      }
      references.add(token);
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

  const expression = sum();
  if (cursor < tokens.length) throw new Error(`Неожиданный символ «${tokens[cursor]}».`);
  return { expression, references };
}

type Frame = { id: string; expression: Expression; dependencies: Iterator<string> };

export function evaluateFormulas(objects: InteractiveObject[]): Map<string, FormulaResult> {
  const results = new Map<string, FormulaResult>();
  const variables = new Map<string, InteractiveObject | null>();
  const pending = new Map<string, Frame>();
  const active = new Set<string>();

  for (const object of objects) {
    const name = object.variable.trim();
    if (name) variables.set(name, variables.has(name) ? null : object);
    if (object.control.type !== 'formula') continue;
    try {
      const { expression, references } = compile(object.control.expression);
      pending.set(object.id, { id: object.id, expression, dependencies: references.values() });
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
    if (control.type !== 'formula') throw new Error(`Поле «${name}» не числовое.`);
    const result = results.get(object.id);
    if (!result) throw new Error('Циклическая ссылка между формулами.');
    if ('error' in result) throw new Error(result.error);
    return result.value;
  }

  for (const start of pending.values()) {
    if (results.has(start.id)) continue;
    const stack = [start];
    active.add(start.id);
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const next = frame.dependencies.next();
      if (!next.done) {
        const dependency = variables.get(next.value);
        const target = dependency && pending.get(dependency.id);
        if (target && !results.has(target.id) && !active.has(target.id)) {
          stack.push(target);
          active.add(target.id);
        }
        continue;
      }
      try {
        results.set(frame.id, { value: frame.expression(resolve) });
      } catch (reason) {
        results.set(frame.id, { error: errorMessage(reason) });
      }
      active.delete(frame.id);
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
