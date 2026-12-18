import { groups, parseGroup } from './catalog.mts';
import { writeFile } from 'node:fs/promises';
const cards = (await Promise.all(groups.map(parseGroup))).flat();
await writeFile('src/dh/cards.json', JSON.stringify(cards, null, 2) + '\n');
