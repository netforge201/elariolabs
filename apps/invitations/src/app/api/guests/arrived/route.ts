import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { currentInvitationAccount, sameOrigin } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Wedding-day check-in: marks a guest as arrived (or undoes a mistaken tap). */
export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = z.object({ id: z.string().uuid(), arrived: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const wedding = await db.invitationWedding.findUnique({ where: { accountId: account.id }, select: { id: true } });
  if (!wedding) return NextResponse.json({ error: 'Wedding not found' }, { status: 404 });
  const arrivedAt = parsed.data.arrived ? new Date() : null;
  const result = await db.invitationGuest.updateMany({ where: { id: parsed.data.id, weddingId: wedding.id }, data: { arrivedAt } });
  if (!result.count) return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
  return NextResponse.json({ arrivedAt });
}
