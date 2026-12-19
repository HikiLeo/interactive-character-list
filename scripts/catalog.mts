import { load } from 'cheerio';
import { equipment } from './equipment.mts';
import { catalogImage } from './image.mts';
import type { IncomingMessage, ServerResponse } from 'node:http';

async function page(path: string) {
  const res = await fetch('https://ru.daggerheart.su' + path, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error(path + ' ' + res.status);
  const $ = load(await res.text());
  $('br').replaceWith('\n');
  $('p,li,h6,tr').append('\n');
  $('td,th').append(' ');
  return $;
}
const clean = (s: string) =>
  s
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

export const groups = [
  'class',
  'subclass',
  'ancestry',
  'community',
  'domain-card',
];
export async function parseGroup(kind: string) {
  const cards = [];
  const $ = await page('/' + kind);
  const nodes = $('.card_holder .card[id]').toArray();
  console.log(kind, nodes.length);
  if (!nodes.length) throw Error(kind);
  for (const node of nodes) {
    const el = $(node);
    const read = (selector: string) => clean(el.find(selector).first().text());
    const path = el.find('a.button').attr('href');
    if (!path?.startsWith('/' + kind + '/')) throw Error('Missing card link');
    const title = read('.title');
    let body = clean(el.find('.spellcast,.prelude,.description').text());
    let domain = $('.dropdown-button')
      .filter((i, x) => $(x).attr('value') === el.attr('data-domain'))
      .first()
      .text()
      .trim();
    const level = read('.banner_text');
    const cost = read('.stress_text');
    const label = read('.label');
    if (kind === 'class') {
      const detail = await page(path);
      domain = detail('.class-domain-text')
        .toArray()
        .map((x) => detail(x).text())
        .join(' · ');
      const features = clean(detail('.main_content > .feature-block').text());
      if (!features) throw Error(path);
      body =
        clean(
          detail('.class-stats > div:has(p)')
            .toArray()
            .map(
              (x) =>
                detail(x).find('h2').text() +
                ' ' +
                detail(x).find('p').text().trim(),
            )
            .join(' · '),
        ) +
        '\n\n' +
        features +
        '\n\n' +
        body;
    }
    if (!title || !body || !path?.startsWith('/' + kind + '/'))
      throw Error(path + ' ' + title);
    const info = [
      domain,
      level && 'Ур. ' + level,
      cost && 'Возврат ' + cost,
      kind === 'subclass' && read('.subclass_tier'),
      ['subclass', 'domain-card'].includes(kind) && label,
      read('.source'),
    ]
      .filter(Boolean)
      .join(' · ');
    cards.push({
      id: kind + '/' + node.attribs.id,
      kind,
      title,
      info,
      body,
      path,
      domain,
      level,
      image: catalogImage(el.find('.image img').first().attr('src')),
    });
  }
  if (new Set(cards.map((c) => c.id)).size !== cards.length)
    throw Error('Duplicate IDs');
  return cards;
}

export async function parseEquipment() {
  return equipment(await page('/equipment'));
}
function parse(kind: string) {
  return kind === 'equipment' ? parseEquipment() : parseGroup(kind);
}
const pending = new Map<string, ReturnType<typeof parse>>();
export function catalog(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) {
  if (!req.url?.startsWith('/api/cards/')) return next();
  const kind = req.url.slice('/api/cards/'.length);
  res.setHeader('Cache-Control', 'no-store');
  if (
    req.method !== 'GET' ||
    !(kind === 'equipment' || groups.includes(kind))
  ) {
    res.writeHead(404).end();
    return;
  }
  const request =
    pending.get(kind) ?? parse(kind).finally(() => pending.delete(kind));
  pending.set(kind, request);
  request
    .then((cards) => {
      res
        .writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        .end(JSON.stringify(cards));
    })
    .catch((error) => {
      console.error(kind, error);
      res.writeHead(502).end();
    });
}
