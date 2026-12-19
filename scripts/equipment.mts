import type { CheerioAPI } from 'cheerio';
import { catalogImage } from './image.mts';
export function equipment($: CheerioAPI) {
  const nodes = $(
    '.card.primary-weapon,.card.secondary-weapon,.card.armor',
  ).toArray();
  const items = nodes.map((node) => {
    const el = $(node);
    const slot = el.hasClass('armor')
      ? 'armor'
      : el.hasClass('secondary-weapon')
        ? 'off'
        : 'main';
    const text = (selector: string) => el.find(selector).first().text().trim();
    const lines = el
      .find('.description p')
      .toArray()
      .map((p) => $(p).text().trim());
    const field = (key: string) =>
      lines
        .find((l) => l.startsWith(key + ':'))
        ?.slice(key.length + 1)
        .trim() ?? '';
    const [major = '', severe = ''] = field('Базовые Пороги').split(/\s*\/\s*/);
    const [damage = '', type = ''] = field('Урон').split(/\s*—\s*/);
    const item = {
      id: node.attribs.id,
      slot,
      title: text('.title'),
      image: catalogImage(el.find('.image img').first().attr('src')),
      tier: text('.tier'),
      damage,
      type,
      trait: field('Характеристика'),
      range: field('Дистанция'),
      grip: field('Хват'),
      major,
      severe,
      score: field('Базовый Показатель'),
      feature: lines.slice(slot === 'armor' ? 2 : 4).join('\n'),
    };
    if (
      !item.title ||
      !item.id ||
      (slot === 'armor'
        ? !(major && severe && item.score)
        : !(item.trait && damage && item.range && item.grip))
    )
      throw Error(item.id);
    return item;
  });
  if (!items.length || new Set(items.map((i) => i.id)).size !== items.length)
    throw Error('Invalid equipment');
  return items;
}
