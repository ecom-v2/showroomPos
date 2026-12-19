const itemsValue = (items) => items.reduce((total, item) => total + item.quantity * item.price, 0);

/**
 * What the customer gets back for the returned items. item.price is already the price after the item's own
 * discount. Discounts on the whole bill (bill discount, membership, coupon) are shared over all its items, so
 * returning everything gives back exactly what was paid for the goods, never more. Delivery is not returned.
 */
export function exchangeCredit(order, returnedItems) {
  const billValue = itemsValue(order.cartItems || []);
  if (!(billValue > 0)) return 0;
  const paidForItems = Number(order.grandTotal) - (Number(order.deliveryCharge) || 0) + (Number(order.exchangeAmount) || 0);
  const share = Math.min(1, Math.max(0, paidForItems / billValue));
  return Math.round(itemsValue(returnedItems) * share * 100) / 100;
}
