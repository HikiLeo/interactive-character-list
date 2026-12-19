export function damageRoll(
  formula: string,
  mastery: number,
  feature: string = '',
  die: (sides: number) => number,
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
          () => die(side),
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
