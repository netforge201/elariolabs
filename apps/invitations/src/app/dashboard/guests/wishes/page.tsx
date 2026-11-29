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
        <header className="wish-head">
          {wedding && <p className="wish-couple">{wedding.partnerOne} <span>&amp;</span> {wedding.partnerTwo}</p>}
          <h1>{t.title}</h1>
          <div className="wish-orn" aria-hidden="true"><i /><b>❦</b><i /></div>
          {wishes.length > 0 && <p className="wish-count">{wishes.length} {t.count}</p>}
        </header>
        {wishes.length === 0 ? <p className="wish-empty">{t.empty}</p> : (
          <ol className="wish-list">
            {wishes.map(w => (
              <li key={w.id} className="wish-item">
                <p className="wish-text">“{w.rsvpNote!.trim()}”</p>
                <p className="wish-name">— {w.name}</p>
              </li>
            ))}
          </ol>
        )}
      </article>
    </main>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=Marck+Script&display=swap');
.wish-root { min-height: 100vh; background: #f3eee4; padding: 24px 16px 48px; font-family: 'Cormorant Garamond', Georgia, serif; color: #3b2a22; }
.wish-bar { max-width: 210mm; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; font-family: system-ui, sans-serif; font-size: 14px; }
.wish-bar a { color: #1f3a2e; text-decoration: none; }
.wish-bar button { border: 0; border-radius: 999px; padding: 10px 18px; background: #1f3a2e; color: #fff; font: 600 14px system-ui, sans-serif; cursor: pointer; }
.wish-page { max-width: 210mm; margin: 0 auto; background: #fffdf8; border: 1px solid #e3d6bf; box-shadow: 0 10px 30px rgba(60,40,20,.08); padding: 18mm 16mm; outline: 1px solid #c9a24a; outline-offset: -8mm; }
.wish-head { text-align: center; margin-bottom: 10mm; }
.wish-couple { margin: 0; font-family: 'Marck Script', cursive; font-size: 30px; color: #8c2a2e; }
.wish-couple span { color: #c9a24a; }
.wish-head h1 { margin: 6px 0 0; font-size: 15px; font-weight: 700; letter-spacing: .3em; text-transform: uppercase; }
.wish-orn { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 12px auto 0; color: #c9a24a; }
.wish-orn i { width: 60px; height: 1px; background: #c9a24a; }
.wish-count { margin: 8px 0 0; font-style: italic; color: #8a6e55; }
.wish-empty { text-align: center; font-style: italic; }
.wish-list { list-style: none; margin: 0; padding: 0; columns: 2; column-gap: 10mm; }
.wish-item { break-inside: avoid; margin: 0 0 7mm; padding: 0 0 6mm; border-bottom: 1px solid #ecdfc8; }
.wish-text { margin: 0; font-size: 17px; font-style: italic; line-height: 1.45; white-space: pre-line; }
.wish-name { margin: 3mm 0 0; text-align: right; font-weight: 700; font-size: 15px; color: #8c2a2e; }
@media (max-width: 640px) { .wish-list { columns: 1; } .wish-page { padding: 14mm 10mm; outline-offset: -5mm; } }
@media print {
  @page { size: A4; margin: 10mm; }
  .wish-root { background: #fff; padding: 0; }
  .wish-bar { display: none; }
  .wish-page { box-shadow: none; border: 0; max-width: none; outline: none; padding: 4mm 6mm; }
  .wish-list { columns: 2; }
}
`;
