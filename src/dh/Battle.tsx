import type { Editor } from './model';
import { equip, type Item } from './gear';
import { running } from './abilities';
import type { Source } from './rules';
import './battle.css';

export function attackDice(
  active: Source[],
  dark: boolean,
  modes: Record<string, string>,
  hybrid: number,
) {
  const kinds = running(active).flatMap((a) => a.parts.map((p) => p.kind));
  const plus =
    kinds.includes('Преимущество') ||
    active.some(
      (s) =>
        (s.id === 'domain-card/shadowhunter' && dark) ||
        (s.id === 'domain-card/reckless' && modes[s.id] === 'reckless') ||
        (s.id === 'domain-card/inevitable' && modes[s.id] === 'inevitable'),
    );
  const edge = Number(plus) - Number(kinds.includes('Помеха'));
  return (
    '2d12' +
    (edge > 0 ? ' + d6' : edge < 0 ? ' − d6' : '') +
    (hybrid ? ' + d' + hybrid : '')
  );
}

export function QuickWeapons({
  gear,
  editor,
  fighter,
  choose,
}: {
  gear: Item[];
  editor: Editor;
  fighter: boolean;
  choose: (id: string) => void;
}) {
  const mains = gear
    .filter((x) => x.slot === 'main')
    .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  if (!mains.length && !fighter) return null;
  function change(x?: Item) {
    const next = x
      ? equip(gear, x, true)
      : gear.map((g) => (g.slot === 'armor' ? g : { ...g, active: false }));
    editor.update({ gear: next });
    choose(x?.id ?? 'fighter-strike');
  }
  return (
    <div className="quickWeapons" aria-label="Сменить оружие">
      {fighter && (
        <button
          aria-pressed={!gear.some((g) => g.active && g.slot !== 'armor')}
          onClick={() => change()}
        >
          Удар бойца
        </button>
      )}
      {mains.map((x) => (
        <button key={x.id} aria-pressed={!!x.active} onClick={() => change(x)}>
          {x.title}
        </button>
      ))}
    </div>
  );
}
