import type { Hero } from './model';
import type { Card } from './catalog';

export function domainHand(hero: Hero, cards: Card[]) {
  return cards.filter(
    (c) =>
      c.kind === 'domain-card' &&
      hero.cards.includes(c.id) &&
      !hero.vault.includes(c.id),
  );
}
export function placeCards(hero: Hero, cards: Card[], ids: string[]) {
  const owned = new Set(hero.cards),
    vault = new Set(hero.vault);
  let count = domainHand(hero, cards).length;
  for (const id of ids) {
    if (owned.has(id)) continue;
    owned.add(id);
    if (
      cards.some((c) => c.id === id && c.kind === 'domain-card') &&
      ++count > 5
    )
      vault.add(id);
  }
  return { cards: [...owned], vault: [...vault] };
}
