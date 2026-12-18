import { groups, parseGroup, parseEquipment } from './catalog.mts';
import { writeFile } from 'node:fs/promises';
const cards = (await Promise.all(groups.map(parseGroup))).flat();
await writeFile('src/dh/equipment.json', JSON.stringify(await parseEquipment(), null, 2) + '\n');
await writeFile('src/dh/cards.json', JSON.stringify(cards, null, 2) + '\n');
