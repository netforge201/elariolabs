'use client';

import { useState } from 'react';

type Row = { id: string; arrived: boolean; name: string; alt: string; table: string | null; seat: number | null };
const copy = {
  ru: { arrive: 'Пришёл', arrived: '✓ Пришёл', undo: 'Снять отметку «пришёл»?', came: 'Пришли', title: 'Где сидит гость?', ph: 'Начните вводить имя', none: 'Без места', seat: 'место', nothing: 'Никого не найдено' },
  az: { arrive: 'Gəldi', arrived: '✓ Gəldi', undo: '«Gəldi» qeydi ləğv edilsin?', came: 'Gələnlər', title: 'Qonaq harada oturur?', ph: 'Adı yazmağa başlayın', none: 'Yersiz', seat: 'yer', nothing: 'Heç kim tapılmadı' },
  en: { arrive: 'Arrived', arrived: '✓ Arrived', undo: 'Remove the “arrived” mark?', came: 'Arrived', title: 'Where does the guest sit?', ph: 'Start typing a name', none: 'No seat', seat: 'seat', nothing: 'Nobody found' },
};
const norm = (v: string) => v.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase();

export default function FindSeat({ rows, couple, locale }: { rows: Row[]; couple: string; locale: 'az' | 'ru' | 'en' }) {
  const c = copy[locale];
  const [q, setQ] = useState('');
  const [arrived, setArrived] = useState<Record<string, boolean>>(() => Object.fromEntries(rows.map(r => [r.id, r.arrived])));
  const [busy, setBusy] = useState<string | null>(null);
  const cameCount = Object.values(arrived).filter(Boolean).length;
  async function mark(id: string) {
    const next = !arrived[id];
    if (!next && !window.confirm(c.undo)) return;
    setBusy(id);
    setArrived(a => ({ ...a, [id]: next }));
    const res = await fetch('/api/guests/arrived', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, arrived: next }) }).catch(() => null);
    if (!res?.ok) setArrived(a => ({ ...a, [id]: !next }));
    setBusy(null);
  }
  const n = norm(q.trim());
  const hits = n ? rows.filter(r => norm(`${r.name} ${r.alt}`).includes(n)).slice(0, 30) : [];
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 48px', fontFamily: 'system-ui, sans-serif', color: '#2f2a27' }}>
      <p style={{ fontSize: 13, color: '#8d8580', margin: 0 }}>{couple}</p>
      <h1 style={{ fontSize: 26, margin: '4px 0 6px' }}>{c.title}</h1>
      <p style={{ margin: '0 0 14px', fontSize: 14, color: '#3f8f5a', fontWeight: 600 }}>{c.came}: {cameCount} / {rows.length}</p>
      <input autoFocus type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={c.ph}
        style={{ width: '100%', height: 54, fontSize: 20, padding: '0 16px', borderRadius: 14, border: '2px solid #d9cfd6', outline: 'none' }} />
      <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
        {n && hits.length === 0 && <p style={{ color: '#8d8580' }}>{c.nothing}</p>}
        {hits.map((r, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 14, background: '#fff', border: '1px solid #ece6e9' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{r.name}</div>
              {r.alt && r.alt !== r.name && <div style={{ fontSize: 13, color: '#8d8580' }}>{r.alt}</div>}
            </div>
            <div style={{ textAlign: 'right', flex: 'none' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: r.table ? '#5b3f73' : '#a39a94' }}>{r.table ?? c.none}</div>
              {r.seat && <div style={{ fontSize: 12, color: '#8d8580' }}>{c.seat} {r.seat}</div>}
              <button type="button" disabled={busy === r.id} onClick={() => void mark(r.id)}
                style={{ marginTop: 8, padding: '8px 14px', borderRadius: 10, fontSize: 15, fontWeight: 600, border: arrived[r.id] ? '1px solid #3f8f5a' : '1px solid #d9cfd6', background: arrived[r.id] ? '#e3f1e7' : '#fff', color: arrived[r.id] ? '#1f5b38' : '#5b3f73' }}>
                {arrived[r.id] ? c.arrived : c.arrive}
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
