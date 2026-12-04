import { FREE_TEMPLATE_COUNT } from './themes.js';

/** The platform's public brand. Domains come from deployment config (ROOT_DOMAIN). */
export const BRAND = {
  name: 'MakeEShop',
  /** Ways people write the brand (structured data `alternateName`). */
  alternateNames: ['Make E Shop', 'Make eShop', 'Makee Shop', 'makeeshop.in'],
  tagline: 'Create your online store in India',
  description: `MakeEShop is an online store builder for Indian businesses: pick one of ${FREE_TEMPLATE_COUNT} free templates, accept UPI, cards and cash on delivery through your own gateway, ship orders and prepare GST invoices and returns, all from one admin. Start free for 7 days, no card needed.`,
} as const;
