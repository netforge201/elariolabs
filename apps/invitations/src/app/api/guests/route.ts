import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { currentInvitationAccount, sameOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { TEMPLATE_IDS, resolveTemplate } from '@/app/components/invitation/catalog';

const templateSchema = z.enum(TEMPLATE_IDS as [string, ...string[]]);

export const dynamic = 'force-dynamic';

function slugify(value: string) {
  return value.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 45) || 'guest';
}

export async function GET() {
  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true },
  });
  if (!wedding) return NextResponse.json({ guests: [] });

  const guests = await db.invitationGuest.findMany({
    where: { weddingId: wedding.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, slug: true, template: true, createdAt: true },
  });

  return NextResponse.json({ guests });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = z.object({
    name: z.string().trim().min(1).max(160),
    template: templateSchema.optional(),
    side: z.enum(['bride', 'groom', 'shared']).optional(),
  }).safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a guest name (1–160 characters).' }, { status: 400 });
  }

  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true, template: true, theme: true },
  });
  if (!wedding) {
    return NextResponse.json({ error: 'Create and save the wedding first.' }, { status: 400 });
  }

  const base = slugify(parsed.data.name);
  let slug = `${base}-${randomBytes(4).toString('hex')}`;

  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await db.invitationGuest.findUnique({ where: { slug } });
    if (!exists) break;
    slug = `${base}-${randomBytes(5).toString('hex')}`;
  }

  const guest = await db.invitationGuest.create({
    data: {
      weddingId: wedding.id,
      name: parsed.data.name,
      slug,
      // Every guest always has a valid design of their own. By default it is the
      // wedding's current design; in global mode it is simply not used for rendering.
      template: parsed.data.template ?? resolveTemplate(wedding.template),
    },
    select: { id: true, name: true, slug: true, template: true, createdAt: true },
  });

  if (parsed.data.side) {
    const theme = (wedding.theme && typeof wedding.theme === 'object' && !Array.isArray(wedding.theme) ? wedding.theme : {}) as Record<string, unknown>;
    const plan = (theme.seatingPlan && typeof theme.seatingPlan === 'object' ? theme.seatingPlan : {}) as Record<string, unknown>;
    const profiles = (plan.guestProfiles && typeof plan.guestProfiles === 'object' ? plan.guestProfiles : {}) as Record<string, unknown>;
    profiles[guest.id] = { side: parsed.data.side, group: '', requiredNeighbors: [], preferredNeighbors: [], excludedNeighbors: [], isVip: false, accessibility: false };
    await db.invitationWedding.update({
      where: { id: wedding.id },
      data: { theme: { ...theme, seatingPlan: { ...plan, guestProfiles: profiles } } as never },
    });
  }

  return NextResponse.json({ guest }, { status: 201 });
}

/** Changes one guest's own design. No other guest and no wedding setting is touched. */
export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = z.object({ id: z.string().uuid(), template: templateSchema })
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid guest design' }, { status: 400 });
  }

  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true },
  });
  if (!wedding) return NextResponse.json({ error: 'Wedding not found' }, { status: 404 });

  const result = await db.invitationGuest.updateMany({
    where: { id: parsed.data.id, weddingId: wedding.id },
    data: { template: parsed.data.template },
  });

  if (!result.count) {
    return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
  }

  const guest = await db.invitationGuest.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, name: true, slug: true, template: true, createdAt: true },
  });

  return NextResponse.json({ guest });
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  const account = await currentInvitationAccount();
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = z.object({ id: z.string().uuid().optional(), ids: z.array(z.string().uuid()).max(2000).optional() })
    .refine(v => v.id || v.ids?.length)
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid guest ID' }, { status: 400 });
  }

  const wedding = await db.invitationWedding.findUnique({
    where: { accountId: account.id },
    select: { id: true },
  });
  if (!wedding) return NextResponse.json({ error: 'Wedding not found' }, { status: 404 });

  const result = await db.invitationGuest.deleteMany({
    where: { id: { in: parsed.data.ids ?? [parsed.data.id!] }, weddingId: wedding.id },
  });

  if (!result.count) {
    return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, deleted: result.count });
}
