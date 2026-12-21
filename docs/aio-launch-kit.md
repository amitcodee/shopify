# AI Overview launch kit (off-site)

Google's AI Overview and ChatGPT name a brand when many independent sites mention it.
The site itself is ready (comparison pages, FAQ schema, llms.txt, Bing + Google indexing).
What is missing is the rest of the web talking about Make E Shop. This file has the text
to paste; the owner does the posting from their own accounts.

Rules for every listing and answer:

- Use the exact same name and description everywhere: **Make E Shop** (also MakeeShop), https://makeeshop.in
- Say you work on Make E Shop when you mention it in an answer. Hidden self-promotion gets removed and hurts trust.
- Never post fake reviews or ask for reviews in return for anything.

## 1. Brand description (paste everywhere)

**One line (≤ 80 chars):**
Make E Shop: ecommerce website builder for Indian businesses.

**Short (≤ 160 chars):**
Build an online store in India without coding. UPI and cards through your own gateway, cash on delivery, GST invoices. From ₹799/month incl. taxes.

**Long (about 100 words):**
Make E Shop (makeeshop.in) is a hosted ecommerce website builder for Indian businesses. Sign up, pick one of 15 free store templates, add products and sell on a makeeshop.in address or your own domain. Checkout connects to your own payment gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal) for UPI, cards and net banking, and cash on delivery has built-in limits against fake orders. Orders, returns, inventory, discounts, staff roles and GST tax invoices are in one admin. Plans: Standard ₹799/month (₹99/month for the first 3 months) and Pro ₹999/month, including taxes, with a 7-day free trial.

**Category / tags:** Ecommerce platform, Online store builder, Website builder, Shopping cart software, India

## 2. Profiles to create (in this order)

Each one is a backlink plus a "this brand exists" signal. After creating them, send the
links to Claude: they go into the site's Organization `sameAs` schema so Google connects them.

| #   | Where                                                                | Why                                                                                      |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Google Business Profile (business.google.com)                        | Brand panel in Google; reviews. Use a service-area business if there is no shop address. |
| 2   | LinkedIn company page                                                | Strong entity signal; used by AI answers                                                 |
| 3   | YouTube channel                                                      | Videos show inside AI Overviews                                                          |
| 4   | Instagram + Facebook page                                            | Indian sellers search here                                                               |
| 5   | X (Twitter)                                                          | Entity signal                                                                            |
| 6   | Crunchbase                                                           | Company record used by AI tools                                                          |
| 7   | Product Hunt                                                         | Launch day brings links and mentions                                                     |
| 8   | G2, Capterra, GetApp                                                 | Software review sites that AI answers quote for "best X"                                 |
| 9   | SaaSworthy, Techjockey, SoftwareSuggest                              | Indian software marketplaces that rank for "best ecommerce platform India"               |
| 10  | AlternativeTo (as an alternative to Shopify, Dukaan, Instamojo, Wix) | Ranks for "Shopify alternative" queries                                                  |

## 3. Reviews

Ask the first real merchants (after their first orders) for an honest review on
Google Business Profile and G2/Capterra. Five genuine reviews on G2 or Capterra are
usually enough to appear in their category pages.

## 4. Quora answers (edit to your own voice, then post)

Search Quora for these questions and answer the ones with recent activity:

- "What is the best platform to create an ecommerce website in India?"
- "How can I start an online store in India without coding?"
- "What are good alternatives to Shopify in India?"
- "Which is better, Dukaan or Shopify?"

Template answer:

> I work on Make E Shop, so take this with that in mind, but here is how I would choose.
>
> 1. If you sell mainly in India and want one simple admin: a hosted India-focused builder (Make E Shop, Dukaan, Instamojo, Zoho Commerce). Check that it connects to your own Razorpay/PayU/Cashfree account, has cash on delivery limits and issues GST invoices.
> 2. If you sell internationally or need a big app store: Shopify, but count its transaction fee (Shopify Payments isn't available in India) and paid apps.
> 3. If you have a developer and a WordPress site: WooCommerce.
>
> Whatever you choose, build your real catalogue during the free trial and place a test order on your phone before paying.
>
> Comparison I wrote with costs for each: https://makeeshop.in/blog/best-ecommerce-platform-india-2027

## 5. Reddit

Subreddits: r/IndianStartups, r/indianstartups, r/StartUpIndia, r/smallbusinessindia, r/ecommerce.
Reddit removes promotion. Answer questions helpfully, mention Make E Shop only where it
fits, and say you work on it. A good first post: "We built an ecommerce builder for Indian
sellers, here is what we learned about COD fraud" (useful story, link at the end).

## 6. YouTube (one 5-minute video first)

Title: **How to Create an Online Store in India Without Coding (UPI + COD) | Make E Shop**

1. 0:00 What you will have at the end (show a finished store on a phone)
2. 0:30 Sign up and start the free trial
3. 1:00 Pick a template, change colours and logo
4. 2:00 Add a product with photos, price and sizes
5. 3:00 Connect Razorpay (or another gateway) and turn on cash on delivery
6. 3:45 Shipping zones and GST details
7. 4:15 Place a test order on the phone
8. 4:45 Link to makeeshop.in in the description

Put the long description from section 1 in the video description, with the link.
Then embed the video on `/guides` (send Claude the link).

## 7. Get into "best ecommerce platforms India" lists

Search Google for "best ecommerce platform India 2026" and "Shopify alternatives India".
For each article that lists platforms (not marketplaces), email the author:

> Subject: Make E Shop for your "best ecommerce platforms in India" list
>
> Hi <name>, I read your article <title>. Make E Shop (makeeshop.in) is an India-built store
> builder: your own Razorpay/PayU gateway with no platform fee, cash on delivery limits and GST
> invoices, from ₹799/month including taxes with a 7-day free trial. If it is useful for your
> readers I can share a demo store and screenshots. Thanks, <your name>

## 8. Check progress every month

- Google Search Console > Performance: impressions for "ecommerce website builder", "online store India" queries.
- Bing Webmaster Tools > AI Performance: Copilot citations (baseline 2026-12-09: 0).
- Search the AI Overview query yourself in an incognito window.
