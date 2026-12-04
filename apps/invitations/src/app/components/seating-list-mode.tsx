'use client';

import { useMemo, useState } from 'react';
import type { SeatingGuest, SeatingPlanV2 } from '@/lib/seating-types';
import { assignGuestToTable, isTableObject, locateSeat, tableCapacity, unassignGuest } from '@/lib/seating-logic';

type Locale = 'az' | 'ru' | 'en';

const copy = {
  ru: { declined: 'Отказались', declinedTag: 'отказ', search: 'Поиск гостя', all: 'Все', groom: 'Жених', bride: 'Невеста', shared: 'Общие', unseated: 'Без места', people: 'чел.', allSeated: 'Все гости рассажены', hint: 'Отметьте гостей и нажмите на стол — или перетащите', picked: (n: number) => `Выбрано: ${n}. Нажмите на стол`, empty: 'Пусто', noTables: 'Столов пока нет. Добавьте их в режиме «Чертёж».', full: (t: string) => `За столом «${t}» нет свободных стульев`, over: (t: string, p: number, c: number) => `За столом «${t}» будет ${p} чел. при ${c} местах. Всё равно посадить?`, remove: 'Убрать со стола', clear: 'Снять выбор', selectAll: 'Выбрать всех показанных' },
  az: { declined: 'İmtina edənlər', declinedTag: 'imtina', search: 'Qonaq axtar', all: 'Hamısı', groom: 'Bəy', bride: 'Gəlin', shared: 'Ümumi', unseated: 'Yersiz', people: 'nəf.', allSeated: 'Bütün qonaqlar yerləşdirilib', hint: 'Qonaqları seçib masaya basın — və ya sürüşdürün', picked: (n: number) => `Seçilib: ${n}. Masaya basın`, empty: 'Boş', noTables: 'Hələ masa yoxdur. «Plan» rejimində əlavə edin.', full: (t: string) => `«${t}» masasında boş stul yoxdur`, over: (t: string, p: number, c: number) => `«${t}» masasında ${c} yerə ${p} nəfər olacaq. Yenə də oturdulsun?`, remove: 'Masadan götür', clear: 'Seçimi ləğv et', selectAll: 'Göstərilənlərin hamısını seç' },
  en: { declined: 'Declined', declinedTag: 'declined', search: 'Search guests', all: 'All', groom: 'Groom', bride: 'Bride', shared: 'Shared', unseated: 'Unseated', people: 'ppl', allSeated: 'Everyone is seated', hint: 'Tick guests and click a table — or drag them', picked: (n: number) => `${n} selected. Click a table`, empty: 'Empty', noTables: 'No tables yet. Add them in Plan mode.', full: (t: string) => `No free chairs at “${t}”`, over: (t: string, p: number, c: number) => `“${t}” will have ${p} people for ${c} seats. Seat anyway?`, remove: 'Remove from table', clear: 'Clear selection', selectAll: 'Select all shown' },
};

const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export default function SeatingListMode({ plan, guests, locale, onChange, onNotice }: {
  plan: SeatingPlanV2;
  guests: SeatingGuest[];
  locale: Locale;
  onChange: (next: SeatingPlanV2) => void;
  onNotice: (text: string) => void;
}) {
  const c = copy[locale];
  const [query, setQuery] = useState('');
  const [side, setSide] = useState<'' | 'groom' | 'bride' | 'shared'>('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dropOn, setDropOn] = useState<string | null>(null);

  const size = (id: string) => guests.find(g => g.id === id)?.size ?? 1;
  const sideOf = (id: string) => plan.guestProfiles?.[id]?.side ?? 'shared';
  const tables = useMemo(() => plan.objects.filter(isTableObject).sort((a, b) => natural.compare(a.name, b.name)), [plan.objects]);

  const seatedAt = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of plan.assignments) {
      const loc = locateSeat(plan, a.seatId);
      if (loc && !map.has(a.guestId)) map.set(a.guestId, loc.table.id);
    }
    return map;
  }, [plan]);

  const needle = query.trim().toLocaleLowerCase();
  const unseated = guests
    .filter(g => !seatedAt.has(g.id) && !g.declined)
    .filter(g => (!side || sideOf(g.id) === side) && (!needle || g.name.toLocaleLowerCase().includes(needle)))
    .sort((a, b) => natural.compare(a.name, b.name));
  const declinedFree = guests.filter(g => g.declined && !seatedAt.has(g.id)).sort((a, b) => natural.compare(a.name, b.name));
  const unseatedPeople = guests.filter(g => !seatedAt.has(g.id) && !g.declined).reduce((s, g) => s + (g.size ?? 1), 0);

  const peopleAt = (tableId: string) => guests.filter(g => seatedAt.get(g.id) === tableId && !g.declined).reduce((s, g) => s + (g.size ?? 1), 0);

  function seat(ids: string[], tableId: string) {
    const table = tables.find(t => t.id === tableId);
    if (!table || !ids.length) return;
    const moving = ids.filter(id => seatedAt.get(id) !== tableId);
    const after = peopleAt(tableId) + moving.reduce((s, id) => s + size(id), 0);
    const cap = tableCapacity(table);
    if (after > cap && !window.confirm(c.over(table.name, after, cap))) return;
    let next = plan;
    for (const id of moving) {
      const result = assignGuestToTable(next, id, tableId, guests);
      if (!result.ok) { onNotice(c.full(table.name)); break; }
      next = result.plan;
    }
    if (next !== plan) onChange(next);
    setSelected(new Set());
  }

  function toggle(id: string) {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  const dragStart = (id: string) => (e: React.DragEvent) => {
    const ids = selected.has(id) ? [...selected] : [id];
    e.dataTransfer.setData('text/plain', JSON.stringify(ids));
    e.dataTransfer.effectAllowed = 'move';
  };
  const dropIds = (e: React.DragEvent): string[] => { try { return JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return []; } };

  const SideTag = ({ id }: { id: string }) => {
    const s = sideOf(id);
    return <span className={`sl-side sl-side--${s}`}>{s === 'groom' ? c.groom[0] : s === 'bride' ? c.bride[0] : '•'}</span>;
  };

  return (
    <div className="sl-wrap">
      <aside className="sl-left">
        <div className="sl-left-head">
          <strong>{c.unseated}</strong>
          <span>{unseatedPeople} {c.people}</span>
        </div>
        <input type="search" className="sl-search" value={query} placeholder={c.search} onChange={e => setQuery(e.target.value)} />
        <div className="sl-chips">
          {([['', c.all], ['groom', c.groom], ['bride', c.bride], ['shared', c.shared]] as const).map(([v, label]) => (
            <button key={v} type="button" className={side === v ? 'is-on' : ''} onClick={() => setSide(v)}>{label}</button>
          ))}
        </div>
        {unseated.length > 0 && (
          <div className="sl-sel-row">
            <button type="button" onClick={() => setSelected(new Set(unseated.map(g => g.id)))}>{c.selectAll}</button>
            {selected.size > 0 && <button type="button" onClick={() => setSelected(new Set())}>{c.clear}</button>}
          </div>
        )}
        <div className="sl-list"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); let next = plan; for (const id of dropIds(e)) next = unassignGuest(next, id); if (next !== plan) onChange(next); }}>
          {unseated.length === 0 && <p className="sl-muted">{c.allSeated}</p>}
          {unseated.map(g => (
            <label key={g.id} className={`sl-guest ${selected.has(g.id) ? 'is-picked' : ''}`} draggable onDragStart={dragStart(g.id)}>
              <input type="checkbox" checked={selected.has(g.id)} onChange={() => toggle(g.id)} />
              <span className="sl-name">{g.name}{(g.size ?? 1) > 1 && <em> ({g.size})</em>}</span>
              <SideTag id={g.id} />
            </label>
          ))}
          {declinedFree.length > 0 && (
            <details className="sl-declined">
              <summary>{c.declined} ({declinedFree.length})</summary>
              {declinedFree.map(g => <div key={g.id} className="sl-guest is-declined" draggable onDragStart={dragStart(g.id)}><span className="sl-name">{g.name}</span></div>)}
            </details>
          )}
        </div>
      </aside>

      <section className="sl-right">
        <p className={`sl-hint ${selected.size ? 'is-active' : ''}`}>{selected.size ? c.picked(selected.size) : c.hint}</p>
        {tables.length === 0 && <p className="sl-muted">{c.noTables}</p>}
        <div className="sl-tables">
          {tables.map(t => {
            const people = peopleAt(t.id);
            const cap = tableCapacity(t);
            const tone = people > cap ? 'over' : people >= cap - 1 ? 'near' : 'ok';
            const here = guests.filter(g => seatedAt.get(g.id) === t.id).sort((a, b) => natural.compare(a.name, b.name));
            return (
              <div key={t.id} id={`sl-table-${t.id}`} role="button" tabIndex={0}
                className={`sl-table ${selected.size ? 'is-target' : ''} ${dropOn === t.id ? 'is-drop' : ''}`}
                onClick={() => seat([...selected], t.id)}
                onKeyDown={e => { if (e.key === 'Enter') seat([...selected], t.id); }}
                onDragOver={e => { e.preventDefault(); setDropOn(t.id); }}
                onDragLeave={() => setDropOn(cur => (cur === t.id ? null : cur))}
                onDrop={e => { e.preventDefault(); setDropOn(null); seat(dropIds(e), t.id); }}>
                <div className="sl-table-head">
                  <strong>{t.name}</strong>
                  <span className={`sl-count sl-count--${tone}`}>{people}/{cap}</span>
                </div>
                <div className="sl-bar"><i className={`sl-bar--${tone}`} style={{ width: `${Math.min(100, (people / cap) * 100)}%` }} /></div>
                {here.length === 0 ? <p className="sl-muted">{c.empty}</p> : here.map(g => (
                  <div key={g.id} className="sl-seated" draggable onDragStart={dragStart(g.id)} onClick={e => e.stopPropagation()}>
                    <SideTag id={g.id} />
                    <span className="sl-name">{g.name}{(g.size ?? 1) > 1 && <em> ({g.size})</em>}{g.declined && <b className="sl-declined-tag"> · {c.declinedTag}</b>}</span>
                    <button type="button" aria-label={`${c.remove}: ${g.name}`} title={c.remove}
                      onClick={() => onChange(unassignGuest(plan, g.id))}>×</button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
