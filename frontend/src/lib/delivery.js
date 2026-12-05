// Mirrors backend/helpers/shipping.php calculate_cart_delivery — keep in sync.
// Any free-delivery item makes the order free; otherwise the highest per-item
// charge for the zone applies (item without a zone override uses the zone charge).
// baseCharge is the would-be charge, used for the strikethrough display.
export function calculateCartDelivery(items, zone) {
  if (!zone) return { baseCharge: 0, charge: 0, freeByProduct: false }

  let baseCharge = 0
  for (const i of items) {
    const o = i.delivery_charges?.[zone.id]
    const line = o !== undefined && o !== null && o !== '' ? Number(o) : Number(zone.charge)
    baseCharge = Math.max(baseCharge, line)
  }

  const freeByProduct = items.some(i => i.free_delivery)
  return { baseCharge, charge: freeByProduct ? 0 : baseCharge, freeByProduct }
}
