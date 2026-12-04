'use client';

import { useState } from 'react';

type Row = { name: string; alt: string; table: string | null; seat: number | null };
const copy = {
  ru: { title: 'Где сидит гость?', ph: 'Начните вводить имя', none: 'Без места', seat: 'место', nothing: 'Никого не найдено' },
  az: { title: 'Qonaq harada oturur?', ph: 'Adı yazmağa başlayın', none: 'Yersiz', seat: 'yer', nothing: 'Heç kim tapılmadı' },
  en: { title: 'Where does the guest sit?', ph: 'Start typing a name', none: 'No seat', seat: 'seat', nothing: 'Nobody found' },
};
const norm = (v: string) => v.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase();

export default function FindSeat({ rows, couple, locale }: { rows: Row[]; couple: string; locale: 'az' | 'ru' | 'en' }) {
  const c = copy[locale];
  const [q, setQ] = useState('');
  const n = norm(q.trim());
  const hits = n ? rows.filter(r => norm(`${r.name} ${r.alt}`).includes(n)).slice(0, 30) : [];
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 48px', fontFamily: 'system-ui, sans-serif', color: '#2f2a27' }}>
      <p style={{ fontSize: 13, color: '#8d8580', margin: 0 }}>{couple}</p>
      <h1 style={{ fontSize: 26, margin: '4px 0 16px' }}>{c.title}</h1>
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
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
