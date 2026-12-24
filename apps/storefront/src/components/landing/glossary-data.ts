/**
 * The ecommerce glossary (/glossary): short, answer-first definitions of the words Indian
 * merchants meet when they sell online. Each entry opens with a one- or two-sentence definition
 * that stands on its own (what search snippets and answer engines quote), then explains it.
 *
 * Rules for this file: general definitions only; tax and legal entries say they are general
 * information; "In Make E Shop" lines describe only what the product actually does.
 */
export type GlossaryCategory =
  | 'Payments'
  | 'Shipping and orders'
  | 'Tax and GST'
  | 'Store and catalog'
  | 'Growth and search'
  | 'Technical';

export interface GlossaryTerm {
  slug: string;
  term: string;
  /** Other names people search for. */
  aka?: string[];
  category: GlossaryCategory;
  /** Answer-first definition, one or two sentences, readable on its own. */
  definition: string;
  /** Plain-text explanation paragraphs. */
  body: string[];
  /** How the term shows up in the product, only where that is certain. */
  inProduct?: string;
  related: string[];
  /** Deeper reading: guides, articles or feature pages on this site. */
  links: { label: string; href: string }[];
  /** Questions people search about the term, answered on the page and in FAQ data. */
  faqs?: { q: string; a: string }[];
}

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'Payments',
  'Shipping and orders',
  'Tax and GST',
  'Store and catalog',
  'Growth and search',
  'Technical',
];

const TAX_NOTE =
  'This is general information, not tax advice. GST rules change; confirm how they apply to your business with a chartered accountant.';

export const GLOSSARY: GlossaryTerm[] = [
  // Payments
  {
    slug: 'payment-gateway',
    term: 'Payment gateway',
    category: 'Payments',
    definition:
      'A payment gateway is the service that takes a shopper’s online payment (card, UPI, netbanking or wallet), checks it with the bank or payment network, and settles the money into the seller’s bank account.',
    body: [
      'When a shopper pays on your store, they are sent to the gateway’s secure payment page or widget. The gateway confirms whether the payment succeeded and tells your store, which then marks the order as paid. Card numbers and UPI details stay with the gateway, not with your store.',
      'In India, common gateways include Razorpay, PayU, Cashfree, PhonePe and Paytm. Each needs its own account and KYC, charges its own processing fee and decides which payment methods your account can accept.',
      'When you compare gateways, look at more than the headline fee: which payment methods are switched on for your account, how soon money reaches your bank (settlement), how refunds and disputes are handled, and whether the gateway works with your store platform without extra coding.',
    ],
    inProduct:
      'Make E Shop connects to Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe and PayPal with your own API keys, under Settings → Payments. Your own gateway carries no platform transaction fee.',
    related: ['upi', 'settlement', 'chargeback', 'cash-on-delivery'],
    links: [
      { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
      {
        label: 'Best payment gateways for ecommerce in India',
        href: '/blog/best-payment-gateway-ecommerce-india',
      },
      { label: 'Razorpay setup for an online store', href: '/blog/razorpay-setup-online-store' },
    ],
    faqs: [
      {
        q: 'How does a payment gateway work?',
        a: 'The shopper chooses card, UPI, netbanking or a wallet at checkout. The gateway sends the payment to the bank or UPI network, gets an approval or a decline in a few seconds, tells your store the result, and later settles the collected money into your bank account after deducting its fee.',
      },
      {
        q: 'How much does a payment gateway cost in India?',
        a: 'Gateways charge a percentage of each successful payment, plus 18% GST on that fee. The rate depends on the gateway, the payment method and your business, so compare the current rate cards and ask about setup or annual fees before you sign up.',
      },
      {
        q: 'Is a payment gateway the same as a payment aggregator?',
        a: 'Not exactly. A gateway is the technology that passes the payment to the bank. A payment aggregator, authorised by the RBI, also collects the money on your behalf and settles it to you. Most gateways that small Indian sellers sign up with, such as Razorpay or Cashfree, act as both.',
      },
      {
        q: 'Do I need a payment gateway for cash on delivery?',
        a: 'No. COD is collected by the courier and paid to you by the courier. You need a gateway only for payments made online at checkout.',
      },
    ],
  },
  {
    slug: 'upi',
    term: 'UPI (Unified Payments Interface)',
    aka: ['UPI payment'],
    category: 'Payments',
    definition:
      'UPI is India’s real-time bank-to-bank payment system, run by NPCI, that lets a buyer pay from a UPI app (such as a bank app, Google Pay, PhonePe or Paytm) using a UPI ID or QR code.',
    body: [
      'On an online store, UPI is usually offered through a payment gateway: the shopper picks UPI at checkout, approves the payment in their UPI app, and the gateway confirms it to the store. The money then reaches the seller through the gateway’s settlement.',
      'Taking UPI through a gateway, rather than asking shoppers to send money to a personal UPI ID, means every payment is matched to an order automatically and refunds go back through the same route.',
      'For shop counters and markets, a static UPI QR code with your business UPI ID is the simplest way to get paid. For a website, UPI is one of the options inside the payment gateway’s checkout, next to cards and netbanking.',
    ],
    related: ['payment-gateway', 'upi-autopay', 'settlement'],
    links: [
      { label: 'Accept UPI payments on your website', href: '/blog/accept-upi-payments-website' },
      { label: 'Payments features', href: '/features/payments' },
    ],
    faqs: [
      {
        q: 'What is the full form of UPI?',
        a: 'UPI stands for Unified Payments Interface. It was launched in 2016 by NPCI (National Payments Corporation of India) and lets anyone with a bank account pay or receive money instantly from a UPI app.',
      },
      {
        q: 'How does a UPI payment work?',
        a: 'The payer scans a QR code or enters a UPI ID, checks the name and amount in their UPI app, and approves the payment with their UPI PIN. The money moves from their bank account to the receiver’s account within seconds, at any time of day.',
      },
      {
        q: 'Is there a limit on UPI payments?',
        a: 'Yes. NPCI and the banks set limits per transaction and per day; for most payments the limit is ₹1 lakh per transaction, with higher limits for some categories. Your bank or UPI app may set a lower limit.',
      },
      {
        q: 'Can my online store accept UPI without a payment gateway?',
        a: 'You can show a UPI QR code or ID and ask buyers to pay, but you then have to match every payment to an order by hand and cannot refund automatically. A gateway with UPI confirms each payment to the order straight away.',
      },
      {
        q: 'What is a UPI number?',
        a: 'A UPI number is a number-based UPI ID, usually your mobile number, linked to your UPI account so people can pay you without typing a longer UPI ID.',
      },
      {
        q: 'What is the meaning of UPI payment?',
        a: 'A UPI payment is money sent straight from one bank account to another through a UPI app such as BHIM, PhonePe, Google Pay or Paytm, using a UPI ID, a QR code or a mobile number. It is instant and works all day, every day.',
      },
      {
        q: 'What is a UPI account?',
        a: 'A UPI account is your bank account linked to a UPI app. The app gives it a UPI ID (like name@bank) and you set a UPI PIN; there is no separate UPI balance, the money stays in your bank account.',
      },
      {
        q: 'What is a UPI transaction?',
        a: 'A UPI transaction is one payment or collection made over UPI. Each one has a 12-digit UTR or reference number that both sides can use to check or trace it.',
      },
      {
        q: 'Is the UPI full form the same on PhonePe and Google Pay?',
        a: 'Yes. UPI stands for Unified Payments Interface everywhere. PhonePe, Google Pay, Paytm and BHIM are apps built on the same UPI system run by NPCI, so they can all pay each other.',
      },
    ],
  },
  {
    slug: 'upi-autopay',
    term: 'UPI AutoPay',
    aka: ['UPI mandate', 'recurring UPI'],
    category: 'Payments',
    definition:
      'UPI AutoPay is a UPI feature for recurring payments: the payer approves a mandate once in their UPI app, and later charges under that mandate are collected automatically within the limits they approved.',
    body: [
      'It is used for subscriptions, memberships and other repeat bills. The payer can see, pause or cancel the mandate from their UPI app, and is notified before charges as the rules require.',
      'For an online seller, recurring billing needs a gateway account that supports mandates, clear terms about how much and how often you will charge, and an easy way for customers to cancel.',
    ],
    related: ['upi', 'payment-gateway'],
    links: [
      { label: 'UPI AutoPay for subscriptions', href: '/blog/upi-autopay-subscription-ecommerce' },
    ],
    faqs: [
      {
        q: 'Is UPI AutoPay safe?',
        a: 'The payer approves every mandate in their own UPI app with their UPI PIN, can see all active mandates there, and can pause or cancel any of them at any time. Charges above a limit set by NPCI need the UPI PIN again each time.',
      },
      {
        q: 'How do I cancel a UPI AutoPay mandate?',
        a: 'Open the UPI app used to approve it, go to its AutoPay or mandates section, pick the mandate and choose pause or cancel. Future charges under that mandate stop; payments already made are not reversed.',
      },
      {
        q: 'What is UPI AutoPay used for?',
        a: 'Recurring payments such as subscriptions, memberships, insurance premiums, loan EMIs and SIPs. Online stores use it to sell subscription boxes or repeat orders without asking the buyer to pay by hand each time.',
      },
      {
        q: 'What is UPI AutoPay?',
        a: 'UPI AutoPay is a UPI feature for recurring payments. You approve a mandate once with your UPI PIN, and the merchant can then collect the agreed amount on schedule, such as a monthly subscription.',
      },
      {
        q: 'Where can I see my UPI AutoPay details?',
        a: 'In your UPI app, open the AutoPay or mandates section. It lists each active mandate with the merchant, amount, frequency and validity, and lets you pause or cancel it.',
      },
    ],
  },
  {
    slug: 'cash-on-delivery',
    term: 'Cash on delivery (COD)',
    aka: ['COD', 'pay on delivery'],
    category: 'Payments',
    definition:
      'Cash on delivery (COD) is a payment option where the shopper pays the courier in cash (or sometimes by UPI) when the parcel arrives, instead of paying online at checkout.',
    body: [
      'COD lowers the barrier for first-time buyers who do not yet trust a new store, which is why it remains common in India. The cost is risk: some COD orders are refused at the door, and the seller pays shipping both ways on those returns.',
      'Sellers usually manage that risk by confirming COD orders before dispatch, limiting COD by order value or area, and nudging repeat customers towards prepaid payment.',
    ],
    inProduct:
      'Make E Shop can offer cash on delivery from Settings → Payments, with an optional email confirmation step that cancels unconfirmed COD orders after 12 hours. Under Settings → Shipping you can turn COD off for chosen PIN codes.',
    related: ['rto', 'ndr', 'cod-remittance', 'pin-code-serviceability'],
    links: [
      { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
      { label: 'RTO cost calculator', href: '/tools/rto-cost-calculator' },
      { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
    ],
    faqs: [
      {
        q: 'Is cash on delivery safe for sellers?',
        a: 'It brings in buyers who do not want to pay online, but refused parcels (RTO) cost you shipping both ways. Confirming COD orders before dispatch and limiting COD by order value or PIN code keep the risk under control.',
      },
      {
        q: 'When does a seller get COD money?',
        a: 'The courier collects the cash and pays it to the seller (COD remittance) on its own schedule, usually a few days after delivery, minus any COD charge in its rate card.',
      },
      {
        q: 'Can a buyer pay by UPI on cash on delivery?',
        a: 'Many couriers let the delivery person accept UPI at the door. It still counts as a COD order for the seller: the money comes through the courier’s remittance, not your payment gateway.',
      },
      {
        q: 'What does cash on delivery mean in Hindi?',
        a: 'Cash on delivery ka matlab hai: order abhi paise diye bina karein, aur saamaan ghar par milne par delivery partner ko cash ya UPI se payment karein.',
      },
      {
        q: 'What does pay on delivery mean?',
        a: 'Pay on delivery is another name for cash on delivery: you place the order without paying and pay the delivery person, in cash or often by UPI, when the parcel reaches you.',
      },
      {
        q: 'What does pay on delivery mean in Telugu?',
        a: 'In Telugu, pay on delivery means డెలివరీ సమయంలో చెల్లింపు: you pay when the parcel is delivered to you, not while ordering.',
      },
      {
        q: 'Is cash on delivery available on every order?',
        a: 'No. Each store decides. Many limit COD by PIN code, order value or product, and some charge a small COD fee. The checkout shows whether COD is offered for your address.',
      },
    ],
  },
  {
    slug: 'cod-remittance',
    term: 'COD remittance',
    category: 'Payments',
    definition:
      'COD remittance is the transfer of cash-on-delivery money from the courier or shipping aggregator to the seller, after the courier has collected it from shoppers.',
    body: [
      'Couriers collect COD cash at the door, then pay it to the seller on a schedule set in their contract, usually after deducting their charges. Until that transfer arrives, the money is not in your account even though the order is delivered.',
      'Reconcile each remittance against the delivered COD orders it covers, so missing or short payments are spotted early.',
    ],
    related: ['cash-on-delivery', 'settlement'],
    links: [
      {
        label: 'Payment reconciliation for an online store',
        href: '/blog/payment-reconciliation-online-store',
      },
    ],
    faqs: [
      {
        q: 'What does COD remittance mean?',
        a: 'It is the courier or shipping partner paying you the cash it collected from cash on delivery orders, after deducting its COD charges.',
      },
      {
        q: 'How long does COD remittance take?',
        a: 'It depends on your courier or shipping aggregator: payouts often run on a fixed cycle a few days to a week after delivery, and some offer earlier remittance for a fee. Check the cycle in your shipping agreement.',
      },
    ],
  },
  {
    slug: 'settlement',
    term: 'Settlement',
    aka: ['payout'],
    category: 'Payments',
    definition:
      'Settlement is when a payment gateway transfers the money it collected for your orders into your bank account, minus its fees and any refunds or chargebacks.',
    body: [
      'A shopper’s payment is confirmed in seconds, but the money reaches the seller later, in batches, on the gateway’s settlement cycle. Each settlement report lists which payments it includes and what was deducted.',
      'Matching settlements to orders (reconciliation) is how you catch missing payments, unexpected fees and refunds that were paid out twice.',
    ],
    related: ['payment-gateway', 'chargeback', 'cod-remittance'],
    links: [
      {
        label: 'Payment reconciliation for an online store',
        href: '/blog/payment-reconciliation-online-store',
      },
    ],
    faqs: [
      {
        q: 'What does payment settled mean?',
        a: 'For a seller, settled means the payment gateway has transferred the money for that payment to your bank account. A payment can be captured (successful for the buyer) days before it is settled to you.',
      },
      {
        q: 'How long does settlement take in India?',
        a: 'It depends on your payment gateway and account: many settle a few working days after the payment, and some offer faster or instant settlement for an extra fee. Check the settlement schedule in your gateway dashboard.',
      },
      {
        q: 'Why is my settlement amount less than my sales?',
        a: 'The gateway deducts its fees and GST on those fees, and subtracts refunds, chargebacks and any amount it holds in reserve. Match each settlement to its orders in your gateway report to see the difference.',
      },
    ],
  },
  {
    slug: 'chargeback',
    term: 'Chargeback',
    aka: ['payment dispute'],
    category: 'Payments',
    definition:
      'A chargeback is when a card holder disputes a payment with their bank and the bank reverses it, taking the money back from the seller unless the seller proves the order was genuine and delivered.',
    body: [
      'Common reasons are “I did not make this payment”, “I never received it” or “it was not as described”. The gateway tells you about the dispute and gives you a deadline to send evidence: the invoice, delivery proof with tracking, and any messages with the customer.',
      'Clear product pages, honest delivery times, tracking on every order and a fair refund policy prevent most disputes before they start.',
    ],
    related: ['payment-gateway', 'settlement', 'refund'],
    links: [
      { label: 'Returns and refunds policy', href: '/blog/returns-refunds-policy-ecommerce' },
    ],
    faqs: [
      {
        q: 'What is a chargeback on a credit card?',
        a: 'The card holder asks their bank to reverse a charge, for example because they do not recognise it or the order never arrived. The bank takes the money back from the seller, who can send evidence such as proof of delivery to contest it.',
      },
      {
        q: 'What is the difference between a chargeback and a refund?',
        a: 'A refund is started by the seller. A chargeback is forced by the buyer’s bank, often comes with a dispute fee, and too many of them can put a seller’s payment account at risk.',
      },
      {
        q: 'How can an online store reduce chargebacks?',
        a: 'Use a store name buyers recognise on their statement, share tracking, keep proof of delivery, answer customers quickly and refund when an order really went wrong, before the buyer goes to their bank.',
      },
    ],
  },
  {
    slug: 'refund',
    term: 'Refund',
    category: 'Payments',
    definition:
      'A refund returns some or all of a customer’s payment, normally to the same payment method they used, after a cancellation, return or problem with the order.',
    body: [
      'Online payments are refunded through the gateway, which sends the money back to the card, UPI account or wallet; the bank side can take several working days. COD orders have no online payment to reverse, so they are refunded by bank transfer or store credit.',
      'Your refund policy should say who pays return shipping, how long refunds take, and which items cannot be returned.',
    ],
    inProduct:
      'In Make E Shop you refund from the order page; returns can be approved or declined with a reason and items restocked.',
    related: ['chargeback', 'credit-note', 'fulfilment'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
      { label: 'Returns and refunds policy', href: '/blog/returns-refunds-policy-ecommerce' },
    ],
    faqs: [
      {
        q: 'How long does a refund take in India?',
        a: 'Card, UPI and netbanking refunds are started by the seller through the payment gateway and then processed by the bank, which can take several working days. State your refund timeline in your refund policy and start refunds as soon as a return passes inspection.',
      },
      {
        q: 'How do I refund a cash on delivery order?',
        a: 'There is no online payment to reverse, so sellers usually ask for the buyer’s UPI ID or bank details and transfer the amount, or offer store credit if the buyer agrees. Write down the method in your refund policy.',
      },
      {
        q: 'Is a refund policy mandatory for online stores in India?',
        a: 'The Consumer Protection (E-Commerce) Rules, 2020 require online sellers to show their return, refund, exchange and cancellation terms clearly to buyers. A short, specific refund policy linked from your footer and checkout covers this.',
      },
      {
        q: 'What does refund to the original payment method mean?',
        a: 'The money goes back to the same card, UPI account or wallet the buyer paid with, not as cash or store credit. The bank or app then shows the credit on that account.',
      },
      {
        q: 'What happens if I was charged twice for one order?',
        a: 'A failed or duplicate charge is often reversed automatically by the bank or gateway within a few working days. If not, contact the store with both transaction references so it can refund the duplicate payment.',
      },
    ],
  },

  // Shipping and orders
  {
    slug: 'rto',
    term: 'RTO (Return to Origin)',
    aka: ['return to origin'],
    category: 'Shipping and orders',
    definition:
      'RTO (Return to Origin) is when a courier cannot deliver a parcel, for example because the buyer refused it or could not be reached, and sends it back to the seller.',
    body: [
      'RTO is most common on cash-on-delivery orders. The seller usually pays forward and return shipping, the product is out of stock while it travels, and packaging may need replacing, so a high RTO rate quietly eats margin.',
      'Confirming COD orders before dispatch, checking addresses and phone numbers, and following up quickly on failed delivery attempts are the usual ways to bring RTO down.',
    ],
    inProduct:
      'In Make E Shop you mark a shipment “Returned to origin (RTO)” on the order, filter the order list by it, and cancel the order to put its stock back.',
    related: ['cash-on-delivery', 'ndr', 'fulfilment', 'pin-code-serviceability'],
    links: [
      { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
      { label: 'RTO cost calculator', href: '/tools/rto-cost-calculator' },
    ],
    faqs: [
      {
        q: 'What does RTO mean in ecommerce?',
        a: 'RTO means Return to Origin: the courier could not deliver the parcel and is sending it back to the seller. It is different from a customer return, which happens after delivery.',
      },
      {
        q: 'What does “RTO initiated” mean?',
        a: 'The courier has given up delivering the parcel, usually after failed attempts or a refusal, and has started sending it back to the seller’s address.',
      },
      {
        q: 'Who pays for RTO?',
        a: 'Usually the seller: the forward shipping is already spent, and couriers charge a return fee too. That is why sellers track their RTO rate and confirm COD orders before dispatch.',
      },
      {
        q: 'What is the RTO full form in courier?',
        a: 'In courier and ecommerce, RTO stands for Return to Origin: the parcel could not be delivered and is sent back to the seller’s pickup address.',
      },
      {
        q: 'What is RTO in delivery?',
        a: 'RTO in delivery means the courier is returning the shipment to the seller, usually after failed attempts because the buyer refused it, was unreachable or the address was wrong.',
      },
    ],
  },
  {
    slug: 'ndr',
    term: 'NDR (Non-Delivery Report)',
    category: 'Shipping and orders',
    definition:
      'An NDR (Non-Delivery Report) is the courier’s notice that a delivery attempt failed, with a reason such as customer unavailable, address incomplete or order refused.',
    body: [
      'Most couriers and shipping aggregators give the seller a short window to act on an NDR: contact the buyer, correct the address or request another attempt. Orders with no action often turn into RTO.',
      'Checking NDRs daily and calling or messaging the buyer the same day is one of the cheapest ways to save deliveries.',
    ],
    related: ['rto', 'cash-on-delivery'],
    links: [
      {
        label: 'Delivery partners for ecommerce in India',
        href: '/blog/delivery-partners-ecommerce-india',
      },
    ],
  },
  {
    slug: 'pin-code-serviceability',
    term: 'PIN code serviceability',
    aka: ['pincode serviceability', 'pincode check', 'delivery check'],
    category: 'Shipping and orders',
    definition:
      'PIN code serviceability is whether a seller (or its courier) can deliver to a given Indian PIN code, and on what terms, such as prepaid only or within how many days.',
    body: [
      'Couriers publish the PIN codes they serve, and coverage thins out beyond large cities. Sellers of perishable, fragile or heavy goods often limit themselves to an area they can serve well.',
      'Showing a PIN code check on the product page tells shoppers before they order whether delivery and cash on delivery are possible, which avoids cancelled orders and RTO from addresses the seller cannot reach.',
    ],
    inProduct:
      'In Make E Shop, Settings → Shipping → Delivery & PIN codes lists the PIN codes you deliver to (or exclude), PIN codes without cash on delivery and a delivery time. Product pages show a “Check delivery” box and checkout refuses addresses outside the list. Couriers are not checked automatically.',
    related: ['cash-on-delivery', 'rto', 'fulfilment'],
    links: [
      { label: 'Set up shipping and taxes (guide)', href: '/guides/shipping-and-taxes' },
      {
        label: 'Delivery partners for ecommerce in India',
        href: '/blog/delivery-partners-ecommerce-india',
      },
    ],
    faqs: [
      {
        q: 'What does “PIN code is not serviceable” mean?',
        a: 'It means the seller or its courier does not deliver to that PIN code, or does not offer the chosen option (such as cash on delivery) there. The order cannot be shipped to that address as it is.',
      },
      {
        q: 'How do I check if a PIN code is serviceable?',
        a: 'Check your courier’s serviceable PIN code list, or your courier aggregator’s serviceability tool, before you accept the order. Showing a PIN code check on product pages lets shoppers see it themselves.',
      },
      {
        q: 'Why is cash on delivery not available on some PIN codes?',
        a: 'Couriers limit COD in some areas because of collection and return risk, and sellers often turn COD off where returns are high.',
      },
    ],
  },
  {
    slug: 'fulfilment',
    term: 'Order fulfilment',
    aka: ['fulfillment'],
    category: 'Shipping and orders',
    definition:
      'Order fulfilment is everything between a paid order and the customer receiving it: picking the items, packing them, labelling and handing the parcel to a courier, and sharing tracking.',
    body: [
      'A dependable fulfilment routine matters more than speed alone: the right item, safely packed, with tracking sent the same day. Returns and exchanges are the reverse half of the same process.',
      'Small stores usually pack in-house; larger ones may use a warehouse or third-party fulfilment partner.',
    ],
    inProduct:
      'In Make E Shop you print packing slips (one order or many at once), mark orders fulfilled with the courier and tracking number, and later mark them out for delivery or delivered; the customer is emailed at each step.',
    related: ['rto', 'draft-order', 'refund'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
      { label: 'The order fulfilment process', href: '/blog/order-fulfillment-process-ecommerce' },
    ],
  },
  {
    slug: 'draft-order',
    term: 'Draft order',
    category: 'Shipping and orders',
    definition:
      'A draft order is an order the seller creates on the customer’s behalf, for example for a phone or WhatsApp sale, and then sends the customer an invoice or payment link to complete.',
    body: [
      'Draft orders keep offline and chat sales in the same system as website orders, so stock, invoices and reports stay correct.',
    ],
    inProduct: 'In Make E Shop: Draft orders → Create order, then Send invoice.',
    related: ['fulfilment', 'tax-invoice'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
    ],
    faqs: [
      {
        q: 'When should I use a draft order?',
        a: 'Use one when a customer orders by phone, WhatsApp or in person, or asks for a custom quote. You build the order for them, apply any special price or discount, and send a link so they can pay online.',
      },
      {
        q: 'Is a draft order a real order?',
        a: 'Not until it is paid or confirmed. A draft does not normally hold stock or appear in sales reports; it becomes a regular order when the customer completes it.',
      },
      {
        q: 'What is the difference between a draft order and an invoice?',
        a: 'A draft order is the order being prepared. The invoice is the bill sent for it, often with a payment link; once paid, a tax invoice is issued for the completed order.',
      },
    ],
  },
  {
    slug: 'abandoned-checkout',
    term: 'Abandoned checkout',
    aka: ['abandoned cart'],
    category: 'Shipping and orders',
    definition:
      'An abandoned checkout is a checkout a shopper started, usually after entering an email or phone number, but left before paying.',
    body: [
      'Shoppers leave for many reasons: unexpected shipping costs, a payment that failed, a slow page or simply comparing prices. Each abandoned checkout is a lead who has already shown intent.',
      'Fixing the cause (clear shipping costs early, more payment options, a faster checkout) usually recovers more sales than reminder messages alone.',
    ],
    inProduct: 'Make E Shop lists abandoned checkouts in the admin so you can follow up.',
    related: ['conversion-rate', 'average-order-value'],
    links: [
      { label: 'Abandoned cart recovery guide', href: '/blog/abandoned-cart-recovery-guide' },
    ],
    faqs: [
      {
        q: 'What is abandoned checkout in simple words?',
        a: 'It is when a shopper starts paying, for example by entering their phone number or address, but leaves before the payment is completed. The store keeps their details and cart so it can follow up.',
      },
      {
        q: 'What is the difference between an abandoned cart and an abandoned checkout?',
        a: 'An abandoned cart only has products added. An abandoned checkout went further: the shopper reached the checkout and usually left contact details, which is why it can be followed up with a reminder.',
      },
      {
        q: 'How do I recover abandoned checkouts?',
        a: 'Send a short reminder with a link back to the same checkout within a few hours, answer common doubts (delivery time, returns, COD), and fix the cause if many shoppers leave at the same step.',
      },
    ],
  },

  // Tax and GST
  {
    slug: 'gstin',
    term: 'GSTIN',
    aka: ['GST number', 'GST identification number'],
    category: 'Tax and GST',
    definition:
      'A GSTIN is the 15-character GST Identification Number given to a business registered under GST in India; it starts with the two-digit state code and contains the business’s PAN.',
    body: [
      'A registered business shows its GSTIN on tax invoices and uses it to file GST returns. Buyers who are registered can claim input tax credit only when the seller’s invoice carries a valid GSTIN.',
      'Whether you must register depends on things like your turnover, what you sell and whether you sell to other states. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prints your GSTIN on tax invoices once you add it to your business details; without one, documents are issued as receipts.',
    related: ['tax-invoice', 'hsn-code', 'gstr-1', 'tcs-gst'],
    links: [
      {
        label: 'GST registration for online selling',
        href: '/blog/gst-registration-online-selling-india',
      },
      { label: 'Can you sell online without GST?', href: '/blog/sell-online-without-gst-india' },
    ],
    faqs: [
      {
        q: 'How do I check if a GSTIN is valid?',
        a: 'Use “Search Taxpayer” on the official GST portal (gst.gov.in) and enter the GSTIN. It shows the registered name, state and whether the registration is active.',
      },
      {
        q: 'Do I need a GSTIN to sell online in India?',
        a: 'It depends on how and where you sell and your turnover, and the rules have changed over time, especially for selling through marketplaces. This is general information: confirm your case with a chartered accountant before you start.',
      },
    ],
  },
  {
    slug: 'hsn-code',
    term: 'HSN code',
    aka: ['HSN', 'SAC code'],
    category: 'Tax and GST',
    definition:
      'An HSN (Harmonised System of Nomenclature) code is the number that classifies a product for GST; it decides the tax rate and is shown on tax invoices. Services use a similar SAC code.',
    body: [
      'Each product in your catalog maps to an HSN code, and the GST rate follows from it. Using the wrong code can mean charging the wrong tax, so check the classification for anything unusual.',
      'How many HSN digits you must print depends on your turnover band. ' + TAX_NOTE,
      'Marketplaces such as Amazon and Flipkart also ask for the HSN code when you list a product, because they generate GST invoices for your sales. Use the same code there as on your own website so the tax on your returns matches.',
    ],
    faqs: [
      {
        q: 'What is an HSN description?',
        a: 'The HSN description is the official text in the GST tariff that describes the goods covered by an HSN code. On an invoice you write your own product description along with the matching HSN code.',
      },
    ],
    related: ['gstin', 'tax-invoice', 'marketplace'],
    links: [
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
  },
  {
    slug: 'tax-invoice',
    term: 'Tax invoice',
    aka: ['GST invoice'],
    category: 'Tax and GST',
    definition:
      'A tax invoice is the bill a GST-registered seller issues for a sale, showing the seller’s GSTIN, a unique invoice number, the items with HSN codes, taxable value and the GST charged.',
    body: [
      'Within one state, GST is split into CGST and SGST; for a buyer in another state it is charged as IGST. The place of supply on the invoice decides which applies.',
      'A seller without GST registration cannot charge GST and issues a plain bill or receipt instead. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop numbers invoices automatically, splits CGST/SGST or IGST, and gives each order a PDF invoice.',
    related: ['gstin', 'hsn-code', 'credit-note', 'gstr-1'],
    links: [
      { label: 'GST invoicing features', href: '/features/gst-invoicing' },
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
  },
  {
    slug: 'credit-note',
    term: 'Credit note',
    category: 'Tax and GST',
    definition:
      'A credit note is the document a GST-registered seller issues to reduce or cancel an earlier tax invoice, for example after a return, refund or price correction.',
    body: [
      'Instead of editing or deleting an invoice, you issue a credit note that refers to it. The credit note reduces the tax you owe for the period and appears in your GST returns. ' +
        TAX_NOTE,
    ],
    inProduct: 'Make E Shop creates credit notes for refunds on invoiced orders.',
    related: ['tax-invoice', 'refund', 'gstr-1'],
    links: [
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
    faqs: [
      {
        q: 'What is a credit note in GST?',
        a: 'A document a supplier issues to reduce the value or tax of an invoice already issued, for example after a return, a price cut after the sale or an overcharge. This is general information; check the details with your accountant.',
      },
      {
        q: 'What is the difference between a credit note and a refund?',
        a: 'The credit note is the tax document that reduces the original invoice. The refund is the money actually returned to the buyer. A return with a refund on an invoiced order usually needs both.',
      },
    ],
  },
  {
    slug: 'gstr-1',
    term: 'GSTR-1',
    category: 'Tax and GST',
    definition:
      'GSTR-1 is the GST return in which a registered business reports its outward supplies (sales), invoice-wise for business buyers and in summary for consumers, for each month or quarter.',
    body: [
      'Sales, credit notes and the tax on them are reported in GSTR-1, and the figures flow to your buyers’ input tax credit. The tax itself is paid through GSTR-3B. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prepares GSTR-1 figures from your store’s invoices and credit notes for you or your accountant to review; it does not file returns.',
    faqs: [
      {
        q: 'What is GSTR-1 meaning?',
        a: 'GSTR-1 (sometimes written GST R1) is the return of outward supplies: the sales a registered business made in a month or quarter, with the GST on them.',
      },
      {
        q: 'When is GSTR-1 due?',
        a: 'Monthly filers file GSTR-1 by the 11th of the next month. Businesses in the quarterly QRMP scheme file it by the 13th of the month after the quarter.',
      },
    ],
    related: ['gstr-3b', 'tax-invoice', 'credit-note'],
    links: [{ label: 'Ecommerce tax filing in India', href: '/blog/ecommerce-tax-filing-india' }],
  },
  {
    slug: 'gstr-3b',
    term: 'GSTR-3B',
    aka: ['GST 3B', 'form 3B', '3B return'],
    category: 'Tax and GST',
    definition:
      'GSTR-3B is the summary GST return in which a registered business declares its total sales, tax payable and input tax credit for the period, and pays the net GST due.',
    body: [
      'GSTR-3B and GSTR-1 should agree; mismatches between them are a common cause of notices. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prepares GSTR-3B summary figures from store records for review before filing; filing stays with you or your accountant.',
    faqs: [
      {
        q: 'When is GSTR-3B due?',
        a: 'Monthly filers file GSTR-3B by the 20th of the next month. Small businesses in the quarterly (QRMP) scheme file it quarterly, by the 22nd or 24th depending on their state. Check the GST portal for any extension.',
      },
      {
        q: 'What is the difference between GSTR-1 and GSTR-3B?',
        a: 'GSTR-1 lists your sales invoice by invoice. GSTR-3B is the summary: total sales, tax due, input tax credit claimed and the GST you pay. The sales figures in the two should match.',
      },
      {
        q: 'Is GSTR-3B required if there are no sales?',
        a: 'Yes. A registered business files GSTR-3B for every period, as a nil return if there were no sales or purchases; late filing attracts a late fee.',
      },
      {
        q: 'What is 3B in GST?',
        a: '3B is short for GSTR-3B, the monthly or quarterly summary return in which a GST-registered business reports total sales, the tax on them, the input tax credit it claims, and pays the balance.',
      },
      {
        q: 'What is GSTR-3B with an example?',
        a: 'Say a seller’s sales in a month are ₹1,00,000 at 18% GST, so output tax is ₹18,000. GST paid on purchases for the business is ₹10,000, which is input tax credit. In GSTR-3B the seller reports both and pays the difference, ₹8,000.',
      },
    ],
    related: ['gstr-1', 'tcs-gst'],
    links: [{ label: 'Ecommerce tax filing in India', href: '/blog/ecommerce-tax-filing-india' }],
  },
  {
    slug: 'tcs-gst',
    term: 'TCS under GST',
    aka: ['tax collected at source', 'GSTR-8'],
    category: 'Tax and GST',
    definition:
      'TCS (tax collected at source) under GST is a small percentage that an e-commerce operator, such as a marketplace that collects payment for sellers, must withhold from sellers’ sales and deposit with the government.',
    body: [
      'Marketplaces report it in GSTR-8, and sellers can claim it against their own GST liability. It applies when the operator collects the payment for the seller.',
      'A seller who runs their own website and collects payment through their own gateway is not selling through an e-commerce operator in that sense. ' +
        TAX_NOTE,
    ],
    faqs: [
      {
        q: 'What is the TCS rate under GST?',
        a: 'The TCS rate under GST is 0.5% of the net taxable value of sales made through an e-commerce operator (0.25% CGST + 0.25% SGST, or 0.5% IGST for inter-state sales), since 10 July 2024. Before that it was 1%.',
      },
      {
        q: 'Who collects TCS under GST?',
        a: 'The e-commerce operator, such as a marketplace that collects payment from buyers on behalf of sellers. It deducts TCS from the seller’s payout, deposits it and reports it in GSTR-8.',
      },
      {
        q: 'Does TCS apply if I sell on my own website?',
        a: 'Generally no. When you sell on your own website and collect payment through your own payment gateway, there is no e-commerce operator collecting on your behalf, so no GST TCS is deducted.',
      },
      {
        q: 'How does a seller claim TCS deducted by a marketplace?',
        a: 'The TCS reported by the marketplace shows up for the seller on the GST portal. Once accepted, it is credited to the seller’s electronic cash ledger and can be used to pay GST.',
      },
    ],
    related: ['gstin', 'gstr-3b', 'marketplace'],
    links: [
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
    ],
  },

  // Store and catalog
  {
    slug: 'sku',
    term: 'SKU (Stock Keeping Unit)',
    category: 'Store and catalog',
    definition:
      'A SKU is the seller’s own code for one exact sellable item, such as one size and colour of a shirt, used to track stock, pick orders and read sales reports.',
    body: [
      'Each variant gets its own SKU, so “Blue / M” and “Blue / L” are counted separately. Short, readable SKUs (for example KURTA-BLU-M) make packing and stock counts faster than long random codes.',
    ],
    faqs: [
      {
        q: 'What is the SKU of a product?',
        a: 'A product’s SKU is the seller’s own code for that exact item, for example TSHIRT-BLK-L for a black large T-shirt. It is different from a barcode, which is a standard number shared across sellers.',
      },
    ],
    related: ['variant', 'inventory', 'purchase-order'],
    links: [
      { label: 'Add products and collections (guide)', href: '/guides/add-products' },
      {
        label: 'Inventory management for a small online store',
        href: '/blog/inventory-management-small-online-store',
      },
    ],
  },
  {
    slug: 'variant',
    term: 'Product variant',
    category: 'Store and catalog',
    definition:
      'A product variant is one combination of a product’s options, such as size M in blue, with its own price, stock and SKU, shown under a single product page.',
    body: [
      'Options are the choices (size, colour, material); variants are the combinations. Keeping them on one product page gives shoppers one place to choose and keeps reviews and search ranking together.',
    ],
    related: ['sku', 'collection', 'inventory'],
    links: [{ label: 'Add products and collections (guide)', href: '/guides/add-products' }],
    faqs: [
      {
        q: 'What is the difference between an option and a variant?',
        a: 'An option is an attribute such as size or colour. A variant is one combination of option values, such as Red / M, and can have its own price, SKU, image and stock.',
      },
      {
        q: 'What does “choose a variant” mean when shopping online?',
        a: 'The product comes in more than one version, such as sizes or colours, and you need to pick one before you can add it to your cart.',
      },
    ],
  },
  {
    slug: 'collection',
    term: 'Collection',
    aka: ['product category'],
    category: 'Store and catalog',
    definition:
      'A collection is a group of products shown together on its own page, such as “Silk sarees” or “Gifts under ₹999”, used for navigation and for search pages that rank for category searches.',
    body: [
      'Good collections match how shoppers search and browse. A collection page with a short, useful introduction often ranks better than individual product pages for broad searches.',
    ],
    related: ['variant', 'sku'],
    links: [
      { label: 'Add products and collections (guide)', href: '/guides/add-products' },
      {
        label: 'Collection page optimisation',
        href: '/blog/collection-page-optimization-ecommerce',
      },
    ],
    faqs: [
      {
        q: 'What is a collection in an online store?',
        a: 'A collection is a group of products on one page, such as “Kurtis under ₹999” or “New arrivals”. It helps shoppers browse and gives search engines a page that matches category searches.',
      },
      {
        q: 'What is the difference between a collection and a category?',
        a: 'They do the same job. Some platforms call them categories; others call them collections. A product can usually belong to several collections at once.',
      },
      {
        q: 'How do I make a collection page rank on Google?',
        a: 'Name it the way shoppers search, add a short helpful introduction, keep enough products in it, and link to it from your menu and related products.',
      },
    ],
  },
  {
    slug: 'inventory',
    term: 'Inventory management',
    aka: ['stock management'],
    category: 'Store and catalog',
    definition:
      'Inventory management is keeping an accurate count of how much of each item you have, where it is, and when to reorder, so you do not oversell or tie up cash in slow stock.',
    body: [
      'Online, stock should go down when an order is placed and back up when an order is cancelled or a return is restocked. Regular physical counts catch the differences that creep in.',
    ],
    inProduct:
      'Make E Shop tracks stock per variant and location, with purchase orders and suppliers for restocking.',
    related: ['sku', 'purchase-order', 'variant'],
    links: [
      { label: 'Inventory features', href: '/features/inventory' },
      {
        label: 'Inventory management for a small online store',
        href: '/blog/inventory-management-small-online-store',
      },
    ],
    faqs: [
      {
        q: 'What is meant by inventory in online selling?',
        a: 'Inventory is the stock of products you have ready to sell, counted for each variant (and each location if you have more than one). Tracking it stops you selling items you no longer have.',
      },
      {
        q: 'How should a small online store manage inventory?',
        a: 'Track stock per variant in your store, let it fall automatically with each order, set a low-stock level that tells you when to reorder, and count physical stock regularly to catch mistakes.',
      },
      {
        q: 'What does inventory mean on Meesho or Amazon?',
        a: 'On marketplaces, inventory means the stock quantity you have set for each product or size. When it reaches zero the listing shows out of stock until you update it.',
      },
    ],
  },
  {
    slug: 'purchase-order',
    term: 'Purchase order (PO)',
    category: 'Store and catalog',
    definition:
      'A purchase order is the document a seller sends a supplier to order stock, listing items, quantities and agreed prices; when the goods arrive, they are received against it into inventory.',
    body: [
      'Receiving stock against a PO shows what was ordered versus what actually arrived, which makes short deliveries and price differences visible.',
    ],
    related: ['inventory', 'sku'],
    links: [
      {
        label: 'Purchase orders and stock management',
        href: '/blog/purchase-orders-stock-management',
      },
    ],
  },
  {
    slug: 'custom-domain',
    term: 'Custom domain',
    category: 'Store and catalog',
    definition:
      'A custom domain is your own web address, such as yourbrand.in, used for your online store instead of the platform’s default address.',
    body: [
      'You buy the domain from a registrar, then add DNS records that prove you own it and point it at your store. A custom domain makes the store easier to remember and builds trust, and your search ranking stays with a name you control.',
    ],
    inProduct:
      'Every Make E Shop store has an address on makeeshop.in; you can add your own domain under Settings → Domains with a TXT and a CNAME record, and HTTPS is set up for you.',
    related: ['dns-records', 'ssl-https'],
    links: [
      { label: 'Connect your own domain (guide)', href: '/guides/connect-a-domain' },
      {
        label: 'Domain vs hosting for an online store',
        href: '/blog/domain-vs-hosting-online-store',
      },
    ],
  },
  {
    slug: 'gift-card',
    term: 'Gift card',
    category: 'Store and catalog',
    definition:
      'A gift card is a code with a stored value that the holder can spend at a store, sold to customers as a present or issued by the seller as store credit.',
    body: [
      'Gift cards bring in cash before the goods are delivered and often bring new customers. Keep a clear record of balances, and state any expiry and terms where they are sold.',
    ],
    related: ['discount-code', 'refund'],
    links: [
      { label: 'Run a discount and issue gift cards (guide)', href: '/guides/run-a-discount' },
    ],
    faqs: [
      {
        q: 'What does gift card mean in online shopping?',
        a: 'A gift card is prepaid store credit with a code. The buyer, or the person they give it to, enters the code at checkout and the balance is used to pay for the order.',
      },
      {
        q: 'Can a gift card be used more than once?',
        a: 'Usually yes: if the order costs less than the balance, the rest stays on the card for the next order, unless the store’s terms say otherwise.',
      },
    ],
  },
  {
    slug: 'discount-code',
    term: 'Discount code',
    aka: ['coupon code', 'promo code'],
    category: 'Store and catalog',
    definition:
      'A discount code is a word or code a shopper enters at checkout to get a price reduction, such as a percentage off, a fixed amount off or free shipping.',
    body: [
      'Limits (minimum order value, one use per customer, end date) stop codes from being shared and overused. Track each code’s orders to see whether it brings new buyers or only discounts sales you would have made anyway.',
    ],
    related: ['gift-card', 'average-order-value', 'conversion-rate'],
    links: [
      { label: 'Run a discount and issue gift cards (guide)', href: '/guides/run-a-discount' },
    ],
    faqs: [
      {
        q: 'What is a discount code in online shopping?',
        a: 'A short word or code, such as DIWALI10, that a buyer types at checkout to get money off. The store decides what it gives, who can use it, how often and until when.',
      },
      {
        q: 'What is the difference between a discount code and an automatic discount?',
        a: 'A discount code only applies when the buyer enters it; an automatic discount applies by itself when the cart meets the rule, such as a minimum order value.',
      },
      {
        q: 'What is a coupon code?',
        a: 'A coupon code is the same thing as a discount code: a word or code like DIWALI10 that you type at checkout to get money off, free shipping or another offer.',
      },
      {
        q: 'Is a shopping code the same as a coupon code?',
        a: 'Usually yes. Shopping code, promo code, voucher code and coupon code all mean a code entered at checkout to get an offer from that store.',
      },
    ],
  },

  // Growth and search
  {
    slug: 'd2c',
    term: 'D2C (direct to consumer)',
    aka: ['DTC'],
    category: 'Growth and search',
    definition:
      'D2C (direct to consumer) is a business model where a brand sells to customers directly, usually through its own website, instead of only through distributors, retailers or marketplaces.',
    body: [
      'Selling direct gives the brand its own customer relationship, pricing control and data, at the cost of having to bring in its own traffic. Many Indian brands combine D2C with marketplaces.',
    ],
    related: ['marketplace', 'conversion-rate'],
    links: [
      { label: 'D2C brand building in India', href: '/blog/d2c-brand-building-india' },
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
    ],
    faqs: [
      {
        q: 'What is the full form of D2C?',
        a: 'D2C stands for direct to consumer, sometimes written DTC. It means the brand that makes a product sells it straight to buyers.',
      },
      {
        q: 'What is the difference between D2C and B2C?',
        a: 'B2C covers any business that sells to consumers, including shops reselling other brands. D2C is narrower: the brand itself sells to the consumer, usually through its own website, without distributors or retailers in between.',
      },
      {
        q: 'How do I start a D2C brand online?',
        a: 'You need a product, your own online store with payments and shipping set up, and a way to bring buyers in, such as Instagram, search or ads. Many D2C brands also list on marketplaces for reach while their own site builds repeat customers.',
      },
    ],
  },
  {
    slug: 'marketplace',
    term: 'Online marketplace',
    category: 'Growth and search',
    definition:
      'An online marketplace is a platform such as Amazon, Flipkart or Meesho where many sellers list products and the marketplace controls the storefront, the customer relationship and much of the pricing.',
    body: [
      'Marketplaces bring ready traffic, but charge commissions and fees, and the customer belongs to the marketplace. An own store is the opposite trade: you keep the relationship and the margin, and you bring the traffic.',
    ],
    related: ['d2c', 'tcs-gst'],
    links: [
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
      {
        label: 'Amazon seller vs your own website',
        href: '/blog/amazon-seller-vs-own-website-india',
      },
    ],
    faqs: [
      {
        q: 'Should I sell on a marketplace or my own website?',
        a: 'A marketplace gives you buyers who are already shopping there, but takes a commission and keeps the customer relationship. Your own website gives you control, your customer list and better margins, but you bring the traffic. Many sellers do both.',
      },
      {
        q: 'What fees do online marketplaces charge?',
        a: 'Usually a commission (referral fee) on each sale, a fixed fee per order, shipping charges and sometimes payment collection fees; the rates vary by category and change over time. Work out your margin per product before listing.',
      },
      {
        q: 'What is an online marketplace?',
        a: 'An online marketplace is a website or app where many sellers list products and buyers shop from all of them in one place, such as Amazon, Flipkart or Meesho. The marketplace runs the site and payments and charges sellers fees.',
      },
      {
        q: 'What is the difference between an ecommerce marketplace and an online store?',
        a: 'A marketplace hosts many sellers and owns the customer relationship. An online store is one brand’s own website, where the seller controls prices, design and customer data.',
      },
    ],
  },
  {
    slug: 'conversion-rate',
    term: 'Conversion rate',
    category: 'Growth and search',
    definition:
      'Conversion rate is the share of store visits that end in an order: orders divided by sessions, times 100.',
    body: [
      'It is most useful compared with itself over time, or by traffic source and device, rather than against other businesses: a gift store and an electronics store will never look alike.',
    ],
    related: ['average-order-value', 'abandoned-checkout'],
    links: [
      {
        label: 'Conversion rate optimisation for ecommerce',
        href: '/blog/conversion-rate-optimization-ecommerce',
      },
    ],
  },
  {
    slug: 'average-order-value',
    term: 'Average order value (AOV)',
    aka: ['AOV'],
    category: 'Growth and search',
    definition:
      'Average order value (AOV) is the average amount a customer spends per order: total sales divided by the number of orders over the same period.',
    body: [
      'Raising AOV, for example with bundles or a free-shipping threshold, spreads fixed costs like shipping and packaging over more revenue per parcel.',
    ],
    related: ['conversion-rate', 'discount-code'],
    links: [{ label: 'Profit margins in ecommerce', href: '/blog/profit-margins-ecommerce-india' }],
  },
  {
    slug: 'sitemap',
    term: 'XML sitemap',
    category: 'Growth and search',
    definition:
      'An XML sitemap is a file, usually at /sitemap.xml, that lists a website’s pages for search engines so they can find and recrawl them.',
    body: [
      'A sitemap helps discovery; it does not guarantee indexing or ranking. Submit it in Google Search Console and Bing Webmaster Tools, and keep it to pages you want in search.',
    ],
    inProduct:
      'Every Make E Shop store publishes its own sitemap.xml with products, collections, pages and posts.',
    related: ['structured-data', 'answer-engine-optimization'],
    links: [
      {
        label: 'Sitemaps and robots.txt for ecommerce SEO',
        href: '/blog/ecommerce-sitemap-robots-seo',
      },
    ],
  },
  {
    slug: 'structured-data',
    term: 'Structured data (schema markup)',
    aka: ['schema markup', 'JSON-LD'],
    category: 'Growth and search',
    definition:
      'Structured data is machine-readable information added to a page, usually as schema.org JSON-LD, that tells search engines exactly what the page describes, such as a product’s price and stock or an article’s author and date.',
    body: [
      'It can make a page eligible for rich results such as price, availability and breadcrumbs in search, and it helps answer engines read facts accurately. It must match what the page visibly shows.',
    ],
    related: ['answer-engine-optimization', 'sitemap'],
    links: [
      { label: 'Structured data for ecommerce', href: '/blog/structured-data-schema-ecommerce' },
    ],
  },
  {
    slug: 'answer-engine-optimization',
    term: 'Answer engine optimisation (AEO)',
    aka: ['AEO', 'GEO', 'generative engine optimisation'],
    category: 'Growth and search',
    definition:
      'Answer engine optimisation (AEO), also called generative engine optimisation (GEO), is making your pages easy for AI assistants and AI search (such as ChatGPT, Perplexity, Gemini and Google’s AI Overviews) to understand, trust and cite.',
    body: [
      'In practice it means answering real questions directly in the first sentences, keeping facts specific and consistent across pages, using plain crawlable HTML and structured data, and letting AI crawlers read the site.',
      'No technique guarantees that an assistant will cite you; clear, accurate, useful pages simply give it the best chance.',
    ],
    related: ['structured-data', 'sitemap'],
    links: [
      {
        label: 'Answer engine optimisation for ecommerce',
        href: '/blog/answer-engine-optimization-ecommerce',
      },
      { label: 'Ecommerce SEO checklist for India', href: '/blog/ecommerce-seo-checklist-india' },
    ],
  },

  // Technical
  {
    slug: 'dns-records',
    term: 'DNS records (TXT and CNAME)',
    aka: ['CNAME record', 'TXT record'],
    category: 'Technical',
    definition:
      'DNS records are entries at your domain provider that tell the internet where your domain points: a CNAME record points a name like shop.yourbrand.in at another host, and a TXT record holds text, often used to prove you own the domain.',
    body: [
      'Changes can take from minutes to a few hours to spread across the internet, so a domain that does not verify straight away usually just needs time.',
    ],
    related: ['custom-domain', 'ssl-https'],
    links: [
      { label: 'Connect your own domain (guide)', href: '/guides/connect-a-domain' },
      { label: 'Custom domain setup for ecommerce', href: '/blog/custom-domain-setup-ecommerce' },
    ],
  },
  {
    slug: 'ssl-https',
    term: 'SSL certificate (HTTPS)',
    aka: ['HTTPS', 'TLS'],
    category: 'Technical',
    definition:
      'An SSL (TLS) certificate lets a website load over HTTPS, encrypting what passes between the shopper’s browser and the store, and shows the padlock in the address bar.',
    body: [
      'Browsers warn shoppers away from checkout pages without HTTPS, and search engines prefer secure pages. Certificates expire, so they must be renewed automatically.',
    ],
    inProduct: 'Make E Shop sets up HTTPS for store addresses and for connected custom domains.',
    related: ['custom-domain', 'dns-records', 'two-factor-authentication'],
    links: [{ label: 'Ecommerce security and SSL', href: '/blog/ecommerce-security-ssl-guide' }],
    faqs: [
      {
        q: 'Do I need an SSL certificate for my website?',
        a: 'Yes, for any online store. Browsers mark sites without HTTPS as not secure, payment and sign-in pages need it, and Google uses HTTPS as a ranking signal.',
      },
      {
        q: 'Is an SSL certificate free?',
        a: 'Basic certificates that encrypt the connection are available for free (for example from Let’s Encrypt) and many website platforms install and renew them automatically. Paid certificates add company validation, not stronger encryption.',
      },
      {
        q: 'What is the difference between SSL and TLS?',
        a: 'TLS is the newer, secure version of the SSL protocol. People still say “SSL certificate”, but modern sites use TLS.',
      },
    ],
  },
  {
    slug: 'webhook',
    term: 'Webhook',
    category: 'Technical',
    definition:
      'A webhook is an automatic message one system sends to a URL you choose when something happens, such as “order created” or “payment captured”, so another system can react straight away.',
    body: [
      'Payment gateways use webhooks to confirm payments to your store even if the shopper closes the browser. Stores use them to send orders to accounting, shipping or messaging tools. Webhooks should be signed so the receiver can check they are genuine.',
    ],
    inProduct:
      'Make E Shop sends signed webhooks for store events on the Pro plan, alongside API tokens.',
    related: ['api', 'payment-gateway'],
    links: [
      { label: 'Create API tokens and webhooks (guide)', href: '/guides/api-and-webhooks' },
      { label: 'Ecommerce APIs and webhooks', href: '/blog/ecommerce-api-webhooks-guide' },
    ],
  },
  {
    slug: 'api',
    term: 'API (application programming interface)',
    aka: ['API token'],
    category: 'Technical',
    definition:
      'An API is a defined way for software to read and change data in another system; an API token is the secret key that identifies the program and limits what it may do.',
    body: [
      'Store APIs let you connect your own tools, for example to sync stock with a warehouse system or pull orders into accounting. Give each token only the permissions it needs, and revoke tokens you no longer use.',
    ],
    inProduct: 'Make E Shop offers API tokens with scoped permissions on the Pro plan.',
    related: ['webhook'],
    links: [
      { label: 'Create API tokens and webhooks (guide)', href: '/guides/api-and-webhooks' },
      { label: 'Developer features', href: '/features/developers' },
    ],
  },
  {
    slug: 'two-factor-authentication',
    term: 'Two-factor authentication (2FA)',
    aka: ['2FA', 'two-step verification'],
    category: 'Technical',
    definition:
      'Two-factor authentication (2FA) is a sign-in that needs a second proof besides the password, usually a six-digit code from an authenticator app, so a stolen password alone cannot open the account.',
    body: [
      'For a store admin, where orders, customer data and payouts live, 2FA is one of the most effective protections available. Keep backup codes somewhere safe in case the phone is lost.',
    ],
    inProduct: 'Make E Shop supports authenticator-app 2FA for owner and staff accounts.',
    related: ['ssl-https', 'api'],
    links: [
      { label: 'Invite staff and turn on 2FA (guide)', href: '/guides/invite-staff' },
      { label: 'Security', href: '/security' },
    ],
  },
];

export const findGlossaryTerm = (slug: string) => GLOSSARY.find((t) => t.slug === slug);

/** The term as it reads mid-sentence: "payment gateway", "UPI", "RTO" (no expansion in brackets). */
export function termName(t: GlossaryTerm): string {
  const name = t.term.replace(/\s*\(.*\)$/, '');
  return /^[A-Z][a-z]/.test(name) ? name[0]!.toLowerCase() + name.slice(1) : name;
}

/** The question people search for: "What is a payment gateway?" style, without guessing articles. */
export const termQuestion = (t: GlossaryTerm) => `What is ${termName(t)}?`;
