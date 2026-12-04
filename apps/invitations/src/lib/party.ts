/** How many seats one invitation takes: the couple's own number, else 2 with a spouse, else 1. RSVP answers never change it. */
export function partySizeOf(g: { partySize?: number | null; rsvpStatus?: string | null; rsvpGuests?: number | null; companion?: string | null }) {
  if (g.partySize && g.partySize > 0) return g.partySize;
  return g.companion ? 2 : 1;
}
