/**
 * Payment methods the shop accepts. Only cash (on pickup or on delivery) for now.
 *
 * To add eSewa or Khalti later:
 * 1. Add "esewa" or "khalti" here and as an option in the checkout form (src/ui.jsx, Bag).
 * 2. After the order is saved with status "new", start the payment with the provider's API
 *    and send the customer to the provider's page.
 * 3. Add a callback route in server/api.ts that verifies the payment with the provider
 *    (never trust the browser's redirect alone) and records the result on the order.
 * Keys for the provider go in environment variables, never in the code.
 */
export const PAYMENT_METHODS = ["cash"];
