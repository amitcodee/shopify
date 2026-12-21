import type { MarketingAudience, MarketingContent } from '@repo/contracts';

/**
 * Starting text for each audience, edited by the admin before sending. No prices or plan limits:
 * those change in Platform → Plans, and the pricing and billing pages always show the live ones.
 */
export function marketingDrafts(
  siteUrl: string,
  adminUrl: string,
): Record<MarketingAudience, MarketingContent> {
  return {
    checkout_abandoned: {
      subject: 'Your MakeeShop plan is one step away',
      heading: 'You were almost done',
      body: 'Hi {{name}},\n\nYou started subscribing to a MakeeShop plan but the payment was not completed. Your store and everything in it is still there.\n\nOpen Plan & billing in your store settings to finish. If something went wrong at the payment step, contact us from Help & support and we will look into it.',
      buttonLabel: 'Finish subscribing',
      buttonUrl: `${adminUrl}/stores`,
    },
    not_subscribed: {
      subject: 'Keep your store online with a plan',
      heading: 'Ready to keep selling?',
      body: 'Hi {{name}},\n\nYour MakeeShop store is set up but is not on a paid plan yet. A plan keeps it open to shoppers after the free trial.\n\nCompare the plans and pick the one that fits. You can change it later.',
      buttonLabel: 'See plans',
      buttonUrl: `${siteUrl}/pricing`,
    },
    subscribed: {
      subject: 'Get more from your MakeeShop store',
      heading: 'Thank you for selling with MakeeShop',
      body: 'Hi {{name}},\n\nHere are three things worth checking in your store this week: product photos and descriptions, your shipping rates, and the email shoppers get when they leave without paying.\n\nYou will find all three in your admin.',
      buttonLabel: 'Open my store',
      buttonUrl: `${adminUrl}/stores`,
    },
    no_store: {
      subject: 'Your online store is waiting to be created',
      heading: 'Create your store',
      body: 'Hi {{name}},\n\nYou signed up for MakeeShop but have not created a store yet. Give it a name, pick a design and add your first product.',
      buttonLabel: 'Create my store',
      buttonUrl: `${adminUrl}/stores`,
    },
    all_users: {
      subject: 'News from MakeeShop',
      heading: "What's new at MakeeShop",
      body: 'Hi {{name}},\n\nWrite your news here.',
      buttonLabel: 'Open MakeeShop',
      buttonUrl: `${adminUrl}/stores`,
    },
    leads: {
      subject: 'Start your own online store',
      heading: 'Sell online with your own store',
      body: 'Hi {{name}},\n\nMakeeShop gives your business its own online store: add products, take online payments and manage your orders in one place.\n\nHave a look at the designs and plans, and create your store when you are ready.',
      buttonLabel: 'See MakeeShop',
      buttonUrl: siteUrl,
    },
  };
}

/** The picture on top of each email: a file in the site's /brand/email folder. */
export const marketingBanners: Record<MarketingAudience, { banner: string; bannerAlt: string }> = {
  checkout_abandoned: { banner: 'checkout.jpg', bannerAlt: 'Your plan is one step away' },
  not_subscribed: { banner: 'plans.jpg', bannerAlt: 'Keep your store open for orders' },
  subscribed: { banner: 'grow.jpg', bannerAlt: 'More from your store' },
  no_store: { banner: 'create-store.jpg', bannerAlt: 'Your store starts here' },
  all_users: { banner: 'news.jpg', bannerAlt: "What's new at MakeeShop" },
  leads: { banner: 'sell-online.jpg', bannerAlt: 'Sell online with your own store' },
};
