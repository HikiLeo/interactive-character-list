export function damageRoll(
  formula: string,
  mastery: number,
  feature: string = '',
  die: (sides: number) => number,
  rerollLow = false,
) {
  if (!Number.isInteger(mastery) || mastery < 1 || mastery > 100) return;
  const match =
    /^(d(?:4|6|8|10|12|20)(?:\s*\+\s*d(?:4|6|8|10|12|20))*)(?:\s*\+\s*(\d+))?$/i.exec(
      formula,
    );
  if (!match) return;
  const sides = [...match[1].matchAll(/d(\d+)/gi)].map((x) => Number(x[1]));
  const powerful =
    /бросьте дополнительную кость урона и отбросьте результат с наименьшим/i.test(
      feature,
    );
  const substitute =
    /выбрасываете 1 на кости урона.*наносит (\d+) урона вместо/i.exec(feature);
  const burst =
    /выбрасываете максимальное значение на кости урона, бросьте дополнительную/i.test(
      feature,
    );
  return {
    label: sides.map((side) => mastery + 'd' + side).join(' + '),
    flat: Number(match[2] || 0),
    roll: () => {
      return sides.flatMap((side) => {
        const dice = Array.from(
          { length: mastery + Number(powerful && sides.length === 1) },
          () => {
            const result = die(side);
            return rerollLow && result <= 2 ? die(side) : result;
          },
        );
        if (powerful && sides.length === 1)
          dice.splice(dice.indexOf(Math.min(...dice)), 1);
        const extra = burst
          ? dice.filter((n) => n === side).map(() => die(side))
          : [];
        return [...dice, ...extra].map((n) =>
          n === 1 && substitute ? Number(substitute[1]) : n,
        );
      });
    },
  };
}

export function isWeaponAttack(id: string | undefined) {
  return !!id && id !== 'linked/drakona' && id !== 'linked/ribbet';
}

export function preparedDamage(
  weaponId: string | undefined,
  armed: (id: string) => string | undefined,
  strength: number,
) {
  const smiteId = 'domain-card/smite';
  const rageId = 'domain-card/rage-up';
  const smite = isWeaponAttack(weaponId) && armed(smiteId) === 'smite';
  const rage = weaponId ? armed(rageId) : undefined;
  return {
    smite,
    bonus: strength * (rage === 'rage2' ? 4 : rage === 'rage' ? 2 : 0),
    consumed: [...(smite ? [smiteId] : []), ...(rage ? [rageId] : [])],
  };
}

export function damageTotal(dice: number[], flat: number, smite = false) {
  return dice.reduce((total, die) => total + die, flat) * (smite ? 2 : 1);
}

export function groupDice(
  label: string,
  extra: { amount: number; die: string }[],
  d4 = 0,
  hybrid = 0,
) {
  const pool = new Map<string, number>();
  function add(die: string, n: number) {
    if (n > 0) pool.set(die, (pool.get(die) ?? 0) + n);
  }
  for (const match of label.matchAll(/(\d+)(d\d+)/g))
    add(match[2], Number(match[1]));
  for (const p of extra) add(p.die, p.amount);
  add('d4', d4);
  add('d' + hybrid, hybrid ? 1 : 0);
  return Array.from(pool, ([die, n]) => n + die).join(' + ');
}
