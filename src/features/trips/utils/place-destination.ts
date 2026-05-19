/** True when a place may be added to a trip (trip without destination allows any place). */
export function placeMatchesTripDestination(
  placeDestinationId: string | null | undefined,
  tripDestinationId: string | null,
): boolean {
  if (!tripDestinationId) return true
  return placeDestinationId === tripDestinationId
}
