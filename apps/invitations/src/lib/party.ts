/** How many seats one invitation takes: the couple's own number, else the RSVP count, else derived. */
export function partySizeOf(g: { partySize?: number | null; rsvpStatus?: string | null; rsvpGuests?: number | null; companion?: string | null }) {
  if (g.partySize && g.partySize > 0) return g.partySize;
  if (g.rsvpStatus === 'yes' && g.rsvpGuests && g.rsvpGuests > 0) return g.rsvpGuests;
  return g.companion ? 2 : 1;
}
