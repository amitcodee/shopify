/**
 * Starter outlines for common store pages. They hold only structure and [placeholders] for the
 * merchant's own facts: nothing here claims anything about the store until the merchant writes it.
 */
export interface PageTemplate {
  id: string;
  label: string;
  description: string;
  title: string;
  handle: string;
  body: (store: { name: string; email: string }) => string;
}

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: 'about',
    label: 'About us',
    description: 'Your story, what you sell and why',
    title: 'About us',
    handle: 'about-us',
    body: ({ name }) =>
      [
        `Welcome to ${name}.`,
        '[Who you are: one or two sentences about the people behind the store.]',
        '[What you sell and what makes it different: materials, sourcing, craft or price.]',
        '[Why you started: the problem you wanted to solve or the moment it began.]',
        '[A promise to customers, for example how you pack, check or support every order.]',
      ].join('\n\n'),
  },
  {
    id: 'contact',
    label: 'Contact us',
    description: 'How and when customers can reach you',
    title: 'Contact us',
    handle: 'contact',
    body: ({ email }) =>
      [
        'We are happy to help with orders, sizes and anything else.',
        `Email: ${email}`,
        'Phone / WhatsApp: [your number]',
        'Hours: [e.g. Monday to Saturday, 10 am to 6 pm]',
        'Address: [your business address, if you want to show it]',
        'Please include your order number so we can find your order quickly.',
      ].join('\n\n'),
  },
  {
    id: 'faq',
    label: 'FAQ',
    description: 'Answers to the questions customers ask most',
    title: 'Frequently asked questions',
    handle: 'faq',
    body: () =>
      [
        'How long does delivery take?',
        '[e.g. Orders ship within 1-2 working days and arrive in 3-7 days.]',
        'Do you offer cash on delivery?',
        '[Yes / No, and any order limit.]',
        'Can I return or exchange an item?',
        '[Your return window and how to start a return.]',
        'How do I track my order?',
        'You get an email with your order link, and another with tracking when it ships.',
      ].join('\n\n'),
  },
  {
    id: 'size-guide',
    label: 'Size guide',
    description: 'Measurements that help shoppers pick the right size',
    title: 'Size guide',
    handle: 'size-guide',
    body: () =>
      [
        'How to measure: [chest, waist, length or foot length, and in cm or inches].',
        'S: [measurements]',
        'M: [measurements]',
        'L: [measurements]',
        'XL: [measurements]',
        'Between two sizes? [your advice, e.g. pick the larger size for a relaxed fit].',
      ].join('\n\n'),
  },
];
