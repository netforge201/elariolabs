import { redirect } from 'next/navigation';
import { currentInvitationAccount } from '@/lib/auth';
import { db } from '@/lib/db';
import { normalizeSeatingPlan } from '@/lib/seating-types';
import { locateSeat } from '@/lib/seating-logic';
import { getDashboardLocale } from '@/lib/dashboard-locale';
import FindSeat from './find-seat';

export const dynamic = 'force-dynamic';

/** Phone page for the wedding day: type a name, see the table. */
export default async function FindSeatPage() {
  const account = await currentInvitationAccount();
  if (!account) redirect('/login');
  const locale = await getDashboardLocale();
  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true, partnerOne: true, partnerTwo: true, theme: true },
  });
  if (!wedding) redirect('/dashboard/studio');

  const guests = await db.invitationGuest.findMany({
    where: { weddingId: wedding.id },
    select: { id: true, name: true, inviteName: true, arrivedAt: true },
  });
  const plan = normalizeSeatingPlan((wedding.theme as Record<string, unknown> | null)?.seatingPlan);
  const where = new Map<string, { table: string; seat: number }>();
  for (const a of plan.assignments) {
    if (where.has(a.guestId)) continue;
    const loc = locateSeat(plan, a.seatId);
    if (loc) where.set(a.guestId, { table: loc.table.name, seat: loc.index + 1 });
  }
  const rows = guests.map(g => ({ id: g.id, arrived: !!g.arrivedAt, name: g.name, alt: g.inviteName ?? '', table: where.get(g.id)?.table ?? null, seat: where.get(g.id)?.seat ?? null }));

  return <FindSeat rows={rows} couple={`${wedding.partnerOne} & ${wedding.partnerTwo}`} locale={locale} />;
}
