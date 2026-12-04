import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import PublicInvitation from '@/app/components/public-invitation';
import { normalizeSeatingPlan } from '@/lib/seating-types';
import { invitationTemplate, readMusicSettings, readExtras } from '@/app/components/invitation/catalog';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

async function getGuestInvitation(slug: string) {
  const guest = await db.invitationGuest.findUnique({
    where: { slug },
    include: {
      wedding: {
        include: {
          account: {
            select: { active: true, accessExpiresAt: true },
          },
        },
      },
    },
  });

  if (!guest) return null;

  const wedding = guest.wedding;
  const account = wedding.account;

  if (
    !wedding.isPublished ||
    !wedding.eventDate ||
    !account.active ||
    (account.accessExpiresAt && account.accessExpiresAt <= new Date())
  ) {
    return null;
  }

  return { guest, wedding };
}

const INVITE_WORD: Record<string, string> = { az: 'toy dəvətnaməsi', ru: 'свадебное приглашение', en: 'wedding invitation' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getGuestInvitation(slug);

  if (!result) return {
    title: 'Wedding Invitation',
    robots: { index: false, follow: false },
  };

  const title = `${result.wedding.partnerOne} & ${result.wedding.partnerTwo}`;

  const who = result.guest.inviteName?.trim() || result.guest.name;
  const loc = result.wedding.locale;
  const full = loc === 'ru' ? `${title} - Приглашение для ${who}` : loc === 'en' ? `${title} - Invitation for ${who}` : `${title} - Dəvətnamə ${who}`;
  return {
    title: { absolute: full },
    description: `${title} — ${INVITE_WORD[loc] ?? INVITE_WORD.az}`,
    openGraph: { title: full, description: `${title} — ${INVITE_WORD[loc] ?? INVITE_WORD.az}`, type: 'website' },
    robots: { index: false, follow: false },
  };
}

export default async function GuestInvitationPage({ params }: Props) {
  const { slug } = await params;
  const result = await getGuestInvitation(slug);

  if (!result) notFound();

  const { guest, wedding } = result;

  // Count real opens only: link-preview bots (WhatsApp, Telegram, …) fetch the page too.
  const ua = (await headers()).get('user-agent') ?? '';
  if (ua && !/bot|crawl|spider|preview|whatsapp|telegram|facebookexternalhit|slack|discord|skype|vkshare|curl|wget|python|headless/i.test(ua)) {
    await db.invitationGuest.update({ where: { id: guest.id }, data: { viewCount: { increment: 1 }, lastViewedAt: new Date() } }).catch(() => {});
  }

  const theme = wedding.theme && typeof wedding.theme === 'object' && !Array.isArray(wedding.theme)
    ? wedding.theme as Record<string, unknown>
    : {};

  const seatingPlan = normalizeSeatingPlan(theme.seatingPlan);

  const guestAssignment = seatingPlan.assignments.find(
    assignment => assignment.guestId === guest.id
  );

  let tableName: string | null = null;
  let seatNumber: number | null = null;

  if (guestAssignment) {
    const match = guestAssignment.seatId.match(/^(.*)-seat-(\d+)$/);
    const tableId = match ? match[1] : null;
    const table = tableId
      ? seatingPlan.objects.find(obj => obj.id === tableId)
      : seatingPlan.objects.find(obj =>
          ['round-table', 'rect-table', 'oval-table'].includes(obj.type) &&
          guestAssignment.seatId.startsWith(`${obj.id}-seat-`)
        );

    if (table) {
      tableName = table.name;
      if (match) {
        seatNumber = Number(match[2]) + 1;
      }
    }
  }

  const seatDisplay = seatingPlan.settings.seatDisplay;
  if (seatDisplay === 'none') tableName = null;
  if (seatDisplay !== 'both') seatNumber = null;

  return (
    <PublicInvitation
      // The couple's own label (`name`) never reaches the guest when an invite name is set.
      guestName={guest.inviteName?.trim() || guest.name}
      gender={guest.gender === 'male' || guest.gender === 'female' ? guest.gender : null}
      withFamily={guest.withFamily}
      companion={guest.companion === 'wife' || guest.companion === 'spouse' ? guest.companion : null}
      guestSlug={guest.slug}
      tableName={tableName}
      seatNumber={seatNumber}
      rsvp={guest.rsvpEnabled ? {
        status: guest.rsvpStatus === 'yes' || guest.rsvpStatus === 'no' ? guest.rsvpStatus : null,
        guests: guest.rsvpGuests,
        note: guest.rsvpNote,
      } : null}
      wedding={{
        slug: wedding.slug,
        partnerOne: wedding.partnerOne,
        partnerTwo: wedding.partnerTwo,
        eventDate: wedding.eventDate!.toISOString(),
        eventTime: wedding.eventTime,
        venueName: wedding.venueName,
        venueAddress: wedding.venueAddress,
        welcomeText: wedding.welcomeText,
        story: wedding.story,
        locale: wedding.locale,
        // Global mode → wedding design; individual mode → this guest's design.
        template: invitationTemplate(wedding, guest.template),
        coverImage: typeof theme.coverImage === 'string' ? theme.coverImage : null,
        ...readMusicSettings(theme),
          ...readExtras(theme),
        timezone: wedding.timezone,
      }}
    />
  );
}
