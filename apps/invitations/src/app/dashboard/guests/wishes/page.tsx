import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { currentInvitationAccount } from '@/lib/auth';
import { db } from '@/lib/db';
import { getDashboardLocale } from '@/lib/dashboard-locale';
import PrintButton from './print-button';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Wishes' };

const T = {
  az: { title: 'Qonaqlarımızın arzuları', empty: 'Hələ heç bir arzu yazılmayıb.', print: 'Çap et / PDF kimi saxla', back: '← Qonaqlar', count: 'arzu' },
  ru: { title: 'Пожелания наших гостей', empty: 'Пожеланий пока нет.', print: 'Печать / Сохранить в PDF', back: '← Гости', count: 'пожеланий' },
  en: { title: 'Wishes from our guests', empty: 'No wishes yet.', print: 'Print / Save as PDF', back: '← Guests', count: 'wishes' },
};

export default async function WishesPage() {
  const account = await currentInvitationAccount();
  if (!account) redirect('/login');
  const t = T[await getDashboardLocale()] ?? T.az;

  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true, partnerOne: true, partnerTwo: true },
  });
  const wishes = wedding
    ? (await db.invitationGuest.findMany({
        where: { weddingId: wedding.id, rsvpNote: { not: null } },
        select: { id: true, name: true, rsvpNote: true },
        orderBy: [{ rsvpAt: 'asc' }, { name: 'asc' }],
      })).filter(g => g.rsvpNote?.trim())
    : [];

  return (
    <main className="wish-root">
      <style>{CSS}</style>
      <div className="wish-bar">
        <Link href="/dashboard/guests">{t.back}</Link>
        <PrintButton label={t.print} />
      </div>
      <article className="wish-page">
        <i className="wish-frame" aria-hidden="true" />
        <header className="wish-head">
          {wedding && <p className="wish-couple">{wedding.partnerOne} <span>&amp;</span> {wedding.partnerTwo}</p>}
          <div className="wish-orn" aria-hidden="true">❖ ❖ ❖</div>
          <h1>{t.title}</h1>
          {wishes.length > 0 && <p className="wish-count">{wishes.length} {t.count}</p>}
        </header>
        {wishes.length === 0 ? <p className="wish-empty">{t.empty}</p> : (
          <ol className="wish-list">
            {wishes.map(w => (
              <li key={w.id} className="wish-item">
                <p className="wish-text">“{w.rsvpNote!.trim()}”</p>
                <p className="wish-name">{w.name}</p>
              </li>
            ))}
          </ol>
        )}
      </article>
    </main>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Pinyon+Script&display=swap');
.wish-root { min-height: 100vh; background: #f3eee4; padding: 24px 16px 48px; font-family: 'Cormorant Garamond', Georgia, serif; color: #4a1d24; }
.wish-bar { max-width: 210mm; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; font-family: system-ui, sans-serif; font-size: 14px; }
.wish-bar a { color: #1f3a2e; text-decoration: none; }
.wish-bar button { border: 0; border-radius: 999px; padding: 10px 18px; background: #8c2f39; color: #fff; font: 600 14px system-ui, sans-serif; cursor: pointer; }
.wish-page { position: relative; max-width: 210mm; min-height: 297mm; box-sizing: border-box; margin: 0 auto; background: #fffdf8; box-shadow: 0 10px 30px rgba(60,40,20,.08); padding: 24mm 26mm; }
.wish-frame { position: absolute; inset: 8mm; border: 1.2px solid #8c2f39; pointer-events: none; }
.wish-frame::after { content: ''; position: absolute; inset: 1.6mm; border: .6px solid #c4a15a; }
.wish-head { text-align: center; margin-bottom: 12mm; }
.wish-couple { margin: 0; font-family: 'Pinyon Script', cursive; font-size: 44px; line-height: 1.15; color: #8c2f39; }
.wish-couple span { color: #c4a15a; }
.wish-orn { margin: 4px 0 6px; color: #c4a15a; font-size: 13px; letter-spacing: .4em; }
.wish-head h1 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: .38em; text-transform: uppercase; color: #8a6f4a; }
.wish-count { margin: 8px 0 0; font-style: italic; color: #8a6f4a; }
.wish-empty { text-align: center; font-style: italic; }
.wish-list { list-style: none; margin: 0 auto; padding: 0; max-width: 135mm; }
.wish-item { break-inside: avoid; text-align: center; padding: 0 0 6mm; margin: 0 0 6mm; position: relative; }
.wish-item + .wish-item::before { content: '✦'; position: absolute; top: -9.5mm; left: 0; right: 0; color: #c4a15a; font-size: 10px; }
.wish-item:not(:last-child) { margin-bottom: 12mm; }
.wish-text { margin: 0; font-size: 18px; font-style: italic; line-height: 1.5; white-space: pre-line; color: #3b2a22; }
.wish-name { margin: 2.5mm 0 0; font-weight: 600; font-size: 15px; letter-spacing: .04em; color: #8c2f39; }
@media (max-width: 640px) { .wish-page { padding: 18mm 12mm; min-height: 0; } .wish-frame { inset: 4mm; } .wish-couple { font-size: 34px; } }
@media print {
  @page { size: A4; margin: 18mm 20mm; }
  .wish-root { background: #fff; padding: 0; }
  .wish-bar { display: none; }
  .wish-page { box-shadow: none; max-width: none; min-height: 0; padding: 4mm 6mm; }
  /* Fixed elements repeat on every printed page: the double frame shows on all sheets. */
  .wish-frame { position: fixed; inset: -10mm -12mm; }
}
`;
