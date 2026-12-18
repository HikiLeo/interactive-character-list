import { load } from 'cheerio';
import { writeFile } from 'node:fs/promises';

async function page(path) {
  const res = await fetch('https://ru.daggerheart.su' + path, {
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error(path + ' ' + res.status);
  const $ = load(await res.text());
  $('br').replaceWith('\n');
  $('p,li,h6,tr').append('\n');
  $('td,th').append(' ');
  return $;
}
const clean = (s) =>
  s
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
const cards = [];
for (const kind of [
  'class',
  'subclass',
  'ancestry',
  'community',
  'domain-card',
]) {
  const $ = await page('/' + kind);
  const nodes = $('.card_holder .card[id]').toArray();
  console.log(kind, nodes.length);
  if (!nodes.length) throw Error(kind);
  for (const node of nodes) {
    const el = $(node);
    const read = (selector) => clean(el.find(selector).first().text());
    const path = el.find('a.button').attr('href');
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
    });
  }
}
if (new Set(cards.map((c) => c.id)).size !== cards.length)
  throw Error('Duplicate IDs');
await writeFile('src/dh/cards.json', JSON.stringify(cards, null, 2) + '\n');
