/** The platform's public brand. Domains come from deployment config (ROOT_DOMAIN). */
export const BRAND = {
  name: 'Make E Shop',
  /** Ways people write the brand (structured data `alternateName`). */
  alternateNames: ['MakeeShop', 'MakeEShop', 'Make eShop', 'Makee Shop', 'makeeshop.in'],
  /** The slogan under the logo. */
  slogan: 'Build. Sell. Grow.',
  /** Brand colours from the logo: the vivid green, its accessible shade (AA on white), the ink. */
  colors: { green: '#0abc26', greenAccessible: '#0a7f25', ink: '#031720' },
  tagline: 'Create your online store in India',
  description:
    'Make E Shop is an ecommerce website builder for Indian businesses, with storefront templates, UPI and card payments through supported gateways, cash on delivery, inventory and GST invoicing tools.',
} as const;
