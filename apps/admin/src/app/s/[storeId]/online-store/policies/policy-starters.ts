import type { PolicyKind } from '@repo/contracts';

/**
 * Starter outlines for store policies. They are structure plus [placeholders] for the
 * merchant's own terms: general wording, not legal advice, and nothing is claimed for the store
 * until the merchant fills it in.
 */
export const POLICY_STARTERS: Record<
  PolicyKind,
  (store: { name: string; email: string; currency: string }) => string
> = {
  refund: ({ name, email }) =>
    [
      `Returns and refunds at ${name}`,
      'You can ask for a return within [7] days of delivery. Items must be unused, with tags and original packaging.',
      'Items that cannot be returned: [e.g. innerwear, personalised items, sale items].',
      `To start a return, email ${email} with your order number and photos of the item.`,
      'Once we receive and check the item, we refund to your original payment method within [5-7] working days.',
      'Damaged or wrong item? Tell us within [48 hours] of delivery and we will replace it or refund you in full.',
      'Shipping charges are [not refundable / refunded when the mistake is ours].',
    ].join('\n\n'),
  privacy: ({ name, email }) =>
    [
      `This policy explains how ${name} collects and uses your information.`,
      'What we collect: your name, email, phone number and delivery address when you place an order or create an account, and basic details about how you use the store.',
      'Why we use it: to process and deliver your orders, send order updates, answer your questions and, if you agree, send offers.',
      'Who we share it with: only the services needed to run the store, such as the payment provider, the courier and our store platform. We do not sell your information.',
      'Payments: card and UPI details are handled by the payment provider. We do not store them.',
      `Your choices: you can ask to see, correct or delete your information by emailing ${email}. You can unsubscribe from marketing emails at any time.`,
      'Last updated: [date]',
    ].join('\n\n'),
  terms: ({ name, email, currency }) =>
    [
      `These terms apply when you shop at ${name}. By placing an order you agree to them.`,
      'Products and prices: we try to show products and prices accurately. If an error is found, we will contact you before processing the order, and you can cancel it.',
      'Orders: an order is accepted when we confirm it. We may cancel an order, for example if an item is out of stock, and refund any payment in full.',
      `Payments: prices are in ${currency} and include [GST / applicable taxes].`,
      'Delivery, returns and refunds are covered in our Shipping policy and Refund policy.',
      currency === 'INR'
        ? 'Governing law: these terms are governed by the laws of India. Courts in [your city] have jurisdiction.'
        : 'Governing law: these terms are governed by the laws of [your country]. Courts in [your city] have jurisdiction.',
      `Questions: email ${email}.`,
      'Business details: [legal business name, address, GSTIN if registered].',
    ].join('\n\n'),
  shipping: ({ currency }) =>
    [
      currency === 'INR'
        ? 'Where we ship: [all over India / list of areas].'
        : 'Where we ship: [countries or areas].',
      'Processing time: orders are packed and shipped within [1-2] working days.',
      'Delivery time: usually [3-7] working days after shipping, depending on your location.',
      'Shipping charges: [e.g. a flat charge per order, free above a set order value]. You see the exact charge at checkout.',
      'Cash on delivery: [available / not available], [limits if any].',
      'Tracking: when your order ships, we email you the tracking details.',
      'Delays: festivals, weather or courier issues can delay delivery. We will keep you updated.',
    ].join('\n\n'),
  contact: ({ name, email }) =>
    [
      name,
      `Email: ${email}`,
      'Phone / WhatsApp: [your number]',
      'Address: [your business address]',
      'Hours: [e.g. Monday to Saturday, 10 am to 6 pm]',
    ].join('\n\n'),
};
