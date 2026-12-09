import { describe, expect, it } from 'vitest';
import { cleanDisplayName, fromAddress } from '../src/email/email.js';
import {
  codConfirmationEmail,
  merchantNewOrderEmail,
  type OrderEmailData,
  orderConfirmationEmail,
  shippingConfirmationEmail,
} from '../src/outbox/templates.js';

const order: OrderEmailData = {
  storeName: 'Chai <Co>',
  orderNumber: 1042,
  currency: 'INR',
  total: 349800,
  lines: [
    {
      title: 'Masala <b>Chai</b>',
      variantTitle: '250 g',
      quantity: 2,
      total: 99800,
      imageUrl: 'https://media.example.com/p_w160.webp',
    },
    { title: 'Mug', variantTitle: 'Default', quantity: 1, total: 49900, imageUrl: 'javascript:x' },
  ],
  statusUrl: 'https://chai.example.com/orders/abc',
  subtotal: 369700,
  discountTotal: 30000,
  discountCode: 'WELCOME10',
  shippingTotal: 0,
  taxTotal: 53300,
  taxesIncluded: true,
  shippingAddress: ['Asha Verma', '12 MG Road', 'Bengaluru, KA, 560001', 'India'],
  paymentLabel: 'Cash on delivery',
  customerName: 'Asha Verma',
  customerEmail: 'asha@example.com',
  brand: { color: '#3b2a20', storeUrl: 'https://chai.example.com', supportEmail: 'hi@chai.in' },
};

describe('order emails', () => {
  it('gift cards: shows what is left to pay after the card', () => {
    const cod = { ...order, total: 100000, giftCardAmount: 40000 };
    const mail = codConfirmationEmail('asha@example.com', {
      ...cod,
      confirmUrl: 'https://chai.example.com/orders/confirm/t',
      hours: 12,
    });
    expect(mail.text).toContain('You will pay ₹600.00 in cash');
    expect(mail.text).toContain('To pay on delivery: ₹600.00');
    const paid = orderConfirmationEmail('asha@example.com', {
      ...order,
      total: 100000,
      giftCardAmount: 100000,
      paymentLabel: 'Paid with gift card',
    });
    expect(paid.text).toContain('Gift card: -₹1,000.00');
    expect(paid.text).toContain('Amount paid: ₹0.00');
  });

  it('confirmation: greets by first name, shows totals, address and a branded button', () => {
    const mail = orderConfirmationEmail('asha@example.com', order);
    expect(mail.subject).toBe('Order #1042 confirmed — Chai <Co>');
    expect(mail.fromName).toBe('Chai <Co>');
    expect(mail.replyTo).toBe('hi@chai.in');
    const html = mail.html!;
    expect(html).toContain('Thank you, Asha!');
    expect(html).toContain('WELCOME10');
    expect(html).toContain('Free');
    expect(html).toContain('Taxes (included)');
    expect(html).toContain('Bengaluru, KA, 560001');
    expect(html).toContain('background:#3b2a20');
    expect(html).toContain('https://media.example.com/p_w160.webp');
    // Merchant text is escaped and unsafe links are dropped.
    expect(html).not.toContain('<b>Chai</b>');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('Chai &#60;Co&#62;');
    expect(mail.text).toContain('Discount (WELCOME10)');
    expect(mail.text).toContain('Payment: Cash on delivery');
  });

  it('new order for the merchant names the buyer and links to the admin', () => {
    const mail = merchantNewOrderEmail('owner@chai.in', order, 'https://admin.example.com/o/1');
    expect(mail.subject).toContain('New order #1042');
    expect(mail.fromName).toBeUndefined();
    expect(mail.html).toContain('Asha Verma · asha@example.com');
    expect(mail.html).toContain('https://admin.example.com/o/1');
  });

  it('shipping: tracking button falls back to the order page', () => {
    const tracked = shippingConfirmationEmail('a@example.com', {
      storeName: 'Chai',
      orderNumber: 7,
      trackingNumber: 'DL1',
      trackingUrl: 'https://track.example.com/DL1',
    });
    expect(tracked.html).toContain('Track your package');
    const untracked = shippingConfirmationEmail('a@example.com', {
      storeName: 'Chai',
      orderNumber: 7,
      statusUrl: 'https://chai.example.com/orders/x',
    });
    expect(untracked.html).toContain('View your order');
  });

  it('sender names cannot inject headers', () => {
    expect(cleanDisplayName('Evil\r\nBcc: x@y.z "Shop" <a>')).toBe('Evil Bcc: x@y.z Shop a');
    expect(cleanDisplayName('   ')).toBeUndefined();
    expect(fromAddress('MakeeShop <support@makeeshop.in>')).toBe('support@makeeshop.in');
    expect(fromAddress('support@makeeshop.in')).toBe('support@makeeshop.in');
  });
});
