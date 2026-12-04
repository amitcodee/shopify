import { FREE_TEMPLATE_COUNT } from './themes.js';

/** The platform's public brand. Domains come from deployment config (ROOT_DOMAIN). */
export const BRAND = {
  name: 'MakeeShop',
  /** Ways people write the brand (structured data `alternateName`). */
  alternateNames: ['MakeEShop', 'Make E Shop', 'Make eShop', 'Makee Shop', 'makeeshop.in'],
  /** The slogan under the logo. */
  slogan: 'Build. Sell. Grow.',
  /** Brand colours from the logo: the vivid green, its accessible shade (AA on white), the ink. */
  colors: { green: '#0abc26', greenAccessible: '#0a7f25', ink: '#031720' },
  tagline: 'Create your online store in India',
  description: `MakeeShop is an online store builder for Indian businesses: pick one of ${FREE_TEMPLATE_COUNT} free templates, accept UPI, cards and cash on delivery through your own gateway, ship orders and prepare GST invoices and returns, all from one admin. Start free for 7 days, no card needed.`,
} as const;
