import { NextResponse } from 'next/server';
import { currentInvitationAccount } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Cheap fingerprint of the guest list, polled by open dashboard tabs to stay live. */
export async function GET() {
  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ v: '' }, { status: 401 });
  const wedding = await db.invitationWedding.findUnique({ where: { accountId: account.id }, select: { id: true, updatedAt: true } });
  if (!wedding) return NextResponse.json({ v: '0' });
  const agg = await db.invitationGuest.aggregate({ where: { weddingId: wedding.id }, _count: true, _max: { createdAt: true } });
  return NextResponse.json({ v: `${agg._count}:${agg._max.createdAt?.getTime() ?? 0}:${wedding.updatedAt.getTime()}` });
}
