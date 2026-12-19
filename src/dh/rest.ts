import type { Rule } from './rules';
export function resetCounters(
  rules: Record<string, Rule>,
  event: 'short' | 'long' | 'session',
) {
  return Object.fromEntries(
    Object.entries(rules).map(([id, rule]) => {
      const counter = rule.counter;
      if (!counter) return [id, rule];
      const reset = counter.reset ?? 'short';
      if (reset === event || (event === 'long' && reset === 'short'))
        return [id, { ...rule, counter: { ...counter, value: 0 } }];
      return [id, rule];
    }),
  );
}
