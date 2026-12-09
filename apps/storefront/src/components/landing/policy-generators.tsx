'use client';

import { type ReactNode, useId, useMemo, useState } from 'react';

/**
 * Free policy generators (`/tools/*-policy-generator`). Everything runs in the browser: nothing
 * the seller types is sent anywhere. Output is a plain-text starting point, not legal advice.
 */

const inputClass =
  'h-11 w-full rounded-lg border border-mk-line bg-mk-surface px-3 text-base text-mk-fg placeholder:text-mk-dim focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/30';

function Text({
  label,
  value,
  onChange,
  placeholder,
  hint,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  inputMode?: 'numeric' | 'email' | 'tel' | 'text';
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      <input
        id={id}
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} mt-1.5`}
      />
      {hint ? <p className="mt-1 text-xs text-mk-dim">{hint}</p> : null}
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={`${inputClass} mt-1.5`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Checks({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-sm font-medium text-mk-fg">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <label
              key={o}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1 ${
                on ? 'bg-mk-accent/10 text-mk-fg ring-mk-accent' : 'text-mk-muted ring-mk-line'
              }`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
                className="accent-[var(--color-mk-accent,#0a7f25)]"
              />
              {o}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Business details every policy needs. */
interface Business {
  name: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  officer: string;
}

const EMPTY_BUSINESS: Business = {
  name: '',
  website: '',
  email: '',
  phone: '',
  address: '',
  officer: '',
};

function BusinessFields({ value, onChange }: { value: Business; onChange: (b: Business) => void }) {
  const set = (key: keyof Business) => (v: string) => onChange({ ...value, [key]: v });
  return (
    <>
      <Text
        label="Store or business name"
        value={value.name}
        onChange={set('name')}
        placeholder="Asha Handlooms"
      />
      <Text
        label="Website"
        value={value.website}
        onChange={set('website')}
        placeholder="ashahandlooms.in"
      />
      <Text
        label="Support email"
        value={value.email}
        onChange={set('email')}
        placeholder="help@ashahandlooms.in"
        inputMode="email"
      />
      <Text
        label="Support phone or WhatsApp"
        value={value.phone}
        onChange={set('phone')}
        placeholder="+91 98xxxxxx10"
        inputMode="tel"
      />
      <Text
        label="Business address"
        value={value.address}
        onChange={set('address')}
        placeholder="Shop 4, MG Road, Jaipur, Rajasthan 302001"
      />
      <Text
        label="Grievance officer name"
        value={value.officer}
        onChange={set('officer')}
        placeholder="Asha Verma"
        hint="Online sellers in India are expected to name one."
      />
    </>
  );
}

/** Placeholder text for anything left blank, so the gap is obvious. */
const or = (v: string, fallback: string) => v.trim() || fallback;

function biz(b: Business) {
  return {
    name: or(b.name, '[Store name]'),
    site: or(b.website, '[website]'),
    email: or(b.email, '[support email]'),
    phone: or(b.phone, '[phone]'),
    address: or(b.address, '[business address]'),
    officer: or(b.officer, '[grievance officer name]'),
  };
}

function grievance(b: Business): string {
  const d = biz(b);
  return [
    'Grievance officer',
    `If you have a complaint, contact our grievance officer: ${d.officer}, ${d.email}, ${d.phone}, ${d.address}. We acknowledge every complaint within 48 hours and aim to resolve it within one month.`,
  ].join('\n');
}

const today = () =>
  new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** The generated policy with copy and download buttons. */
function Output({ title, text, file }: { title: string; text: string; file: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="flex min-h-0 flex-col rounded-xl bg-mk-subtle ring-1 ring-mk-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-line px-4 py-3">
        <p className="text-sm font-semibold text-mk-fg">{title}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={copy}
            className="h-9 rounded-lg bg-mk-action px-3 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover"
          >
            {copied ? 'Copied' : 'Copy text'}
          </button>
          <button
            type="button"
            onClick={download}
            className="h-9 rounded-lg px-3 text-sm font-semibold text-mk-fg ring-1 ring-mk-line hover:bg-mk-surface"
          >
            Download .txt
          </button>
        </div>
      </div>
      <pre
        aria-live="polite"
        className="max-h-[36rem] overflow-auto px-4 py-4 font-sans text-sm leading-6 whitespace-pre-wrap text-mk-fg-soft"
      >
        {text}
      </pre>
      <p className="border-t border-mk-line px-4 py-3 text-xs text-mk-dim">
        A starting point, not legal advice. Read it, change anything that does not match how you
        work, and ask a lawyer if you are unsure. Nothing you type leaves your browser.
      </p>
    </div>
  );
}

function Layout({ form, output }: { form: ReactNode; output: ReactNode }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid content-start gap-4 sm:grid-cols-2">{form}</div>
      {output}
    </div>
  );
}

/** A heading and its lines; empty lines (options that are off) are dropped. */
const section = (heading: string, ...lines: string[]) =>
  [heading, ...lines.filter(Boolean)].join('\n');

/* ------------------------------ Return & refund ------------------------------ */

const NON_RETURNABLE = [
  'Innerwear and lingerie',
  'Personalised or custom-made items',
  'Food and perishables',
  'Opened beauty and personal care',
  'Sale or clearance items',
  'Gift cards',
];

type ReturnType = 'returns' | 'exchange' | 'none';
type ReturnShipping = 'pickup' | 'customer' | 'fault';
type CodRefund = 'upi' | 'credit';

export function ReturnPolicyGenerator() {
  const [b, setB] = useState(EMPTY_BUSINESS);
  const [type, setType] = useState<ReturnType>('returns');
  const [days, setDays] = useState('7');
  const [excluded, setExcluded] = useState<string[]>(NON_RETURNABLE.slice(0, 2));
  const [shipping, setShipping] = useState<ReturnShipping>('fault');
  const [refundDays, setRefundDays] = useState('7');
  const [codRefund, setCodRefund] = useState<CodRefund>('upi');
  const [damageHours, setDamageHours] = useState('48');
  const [cancel, setCancel] = useState<'yes' | 'no'>('yes');

  const text = useMemo(() => {
    const d = biz(b);
    const window = or(days, '7');
    const parts: string[] = [`Return and refund policy, ${d.name}`, `Last updated: ${today()}`];
    parts.push(
      `This policy explains how returns, exchanges, refunds and cancellations work for orders placed on ${d.site}.`,
    );
    if (cancel === 'yes') {
      parts.push(
        section(
          'Cancelling an order',
          `You can cancel an order before it is shipped by writing to ${d.email} or ${d.phone} with your order number. Prepaid orders cancelled before shipping are refunded in full. Once an order has shipped, it can no longer be cancelled, but you may be able to return or exchange it under this policy.`,
        ),
      );
    } else {
      parts.push(
        section(
          'Cancelling an order',
          'We start preparing orders as soon as they are placed, so orders cannot be cancelled once confirmed. You may still be able to return or exchange the item under this policy.',
        ),
      );
    }
    if (type === 'none') {
      parts.push(
        section(
          'Returns',
          'We do not accept returns or exchanges for change of mind. If your item arrives damaged, defective or different from what you ordered, see the section below and we will make it right.',
        ),
      );
    } else {
      const what = type === 'returns' ? 'a return or exchange' : 'an exchange';
      parts.push(
        section(
          type === 'returns' ? 'Returns and exchanges' : 'Exchanges',
          `You can ask for ${what} within ${window} days of delivery. The item must be unused, unwashed and in its original packaging with all tags attached.`,
          type === 'exchange'
            ? 'We offer exchanges for a different size, colour or product of the same value. We do not give refunds for change of mind.'
            : '',
          `To start, write to ${d.email} or ${d.phone} with your order number, the item and the reason, and photos if the item is damaged.`,
        ),
      );
      if (excluded.length) {
        parts.push(
          section(
            'Items that cannot be returned',
            ...excluded.map((e) => `- ${e}`),
            'These can still be replaced or refunded if they arrive damaged, defective or wrong.',
          ),
        );
      }
      parts.push(
        section(
          'Return shipping',
          shipping === 'pickup'
            ? 'We arrange a free pickup from your address where our courier partner offers it. If pickup is not available, we will tell you how to send the item back.'
            : shipping === 'customer'
              ? 'You pay for sending the item back unless it reached you damaged, defective or wrong, in which case we cover the cost. Please use a trackable service and keep the receipt.'
              : 'If the return is because of our mistake (damaged, defective or wrong item), we cover the return shipping. For other returns you send the item back at your own cost using a trackable service.',
        ),
      );
    }
    parts.push(
      section(
        'Damaged, defective or wrong items',
        `Please tell us within ${or(damageHours, '48')} hours of delivery at ${d.email} or ${d.phone}, with your order number and photos or an unboxing video. We will replace the item or refund you in full, including shipping.`,
      ),
    );
    parts.push(
      section(
        'Refunds',
        `We check returned items within 2 working days of receiving them. Approved refunds are sent within ${or(refundDays, '7')} working days to the original payment method (UPI, card, net banking or wallet). Your bank may take a few more days to show it.`,
        codRefund === 'upi'
          ? 'For cash on delivery orders, we refund to a UPI ID or bank account you share with us.'
          : 'For cash on delivery orders, we refund as store credit you can use on your next order, or to a UPI ID or bank account if you ask.',
        type === 'exchange'
          ? 'Refunds apply to cancelled orders and to damaged, defective or wrong items that we cannot replace.'
          : '',
      ),
    );
    parts.push(grievance(b));
    parts.push(section('Contact', `${d.name}, ${d.address}. Email ${d.email}, phone ${d.phone}.`));
    return parts.join('\n\n');
  }, [b, type, days, excluded, shipping, refundDays, codRefund, damageHours, cancel]);

  return (
    <Layout
      form={
        <>
          <BusinessFields value={b} onChange={setB} />
          <Choice
            label="What you accept"
            value={type}
            onChange={setType}
            options={[
              { value: 'returns', label: 'Returns and exchanges' },
              { value: 'exchange', label: 'Exchanges only' },
              { value: 'none', label: 'No returns (only damaged or wrong items)' },
            ]}
          />
          {type !== 'none' ? (
            <Text
              label="Return window (days after delivery)"
              value={days}
              onChange={setDays}
              inputMode="numeric"
            />
          ) : null}
          {type !== 'none' ? (
            <Choice
              label="Who pays return shipping"
              value={shipping}
              onChange={setShipping}
              options={[
                { value: 'fault', label: 'We pay only if it is our mistake' },
                { value: 'pickup', label: 'We arrange free pickup' },
                { value: 'customer', label: 'Customer pays (unless our mistake)' },
              ]}
            />
          ) : null}
          <Text
            label="Refund within (working days)"
            value={refundDays}
            onChange={setRefundDays}
            inputMode="numeric"
          />
          <Choice
            label="Cash on delivery refunds"
            value={codRefund}
            onChange={setCodRefund}
            options={[
              { value: 'upi', label: 'To UPI or bank account' },
              { value: 'credit', label: 'Store credit (or UPI on request)' },
            ]}
          />
          <Text
            label="Report damage within (hours)"
            value={damageHours}
            onChange={setDamageHours}
            inputMode="numeric"
          />
          <Choice
            label="Cancel before shipping?"
            value={cancel}
            onChange={setCancel}
            options={[
              { value: 'yes', label: 'Allowed' },
              { value: 'no', label: 'Not allowed' },
            ]}
          />
          {type !== 'none' ? (
            <Checks
              legend="Items that cannot be returned"
              options={NON_RETURNABLE}
              value={excluded}
              onChange={setExcluded}
            />
          ) : null}
        </>
      }
      output={
        <Output title="Your return and refund policy" text={text} file="return-refund-policy.txt" />
      }
    />
  );
}

/* --------------------------------- Shipping --------------------------------- */

type Charges = 'free' | 'threshold' | 'flat' | 'checkout';

export function ShippingPolicyGenerator() {
  const [b, setB] = useState(EMPTY_BUSINESS);
  const [area, setArea] = useState('');
  const [processing, setProcessing] = useState('1-2');
  const [metro, setMetro] = useState('3-5');
  const [rest, setRest] = useState('5-8');
  const [charges, setCharges] = useState<Charges>('threshold');
  const [threshold, setThreshold] = useState('999');
  const [flat, setFlat] = useState('79');
  const [cod, setCod] = useState<'yes' | 'no'>('yes');
  const [codMax, setCodMax] = useState('');
  const [international, setInternational] = useState<'no' | 'yes'>('no');

  const text = useMemo(() => {
    const d = biz(b);
    const parts: string[] = [`Shipping policy, ${d.name}`, `Last updated: ${today()}`];
    parts.push(
      section(
        'Where we deliver',
        area.trim()
          ? `We deliver to ${area.trim()}.`
          : 'We deliver to most pin codes across India. If your pin code is not serviceable, we will tell you before dispatch and refund any payment in full.',
        international === 'yes'
          ? 'We also ship internationally. Delivery times, charges and any customs duties for international orders are shown at checkout or shared on request; duties and taxes charged by the destination country are paid by the buyer.'
          : 'We do not ship outside India at the moment.',
      ),
    );
    parts.push(
      section(
        'Processing time',
        `Orders are packed and handed to our courier partner within ${or(processing, '1-2')} working days. Orders placed on Sundays or public holidays are processed the next working day.`,
      ),
    );
    parts.push(
      section(
        'Delivery time',
        `- Metro cities: ${or(metro, '3-5')} working days after dispatch`,
        `- Rest of India: ${or(rest, '5-8')} working days after dispatch`,
        'These are estimates. Remote areas, weather, festivals and courier delays can add a few days.',
      ),
    );
    const chargeLine =
      charges === 'free'
        ? 'Shipping is free on all orders.'
        : charges === 'threshold'
          ? `Shipping is free on orders of ₹${or(threshold, '999')} and above. Below that, a shipping charge of ₹${or(flat, '79')} applies and is shown at checkout.`
          : charges === 'flat'
            ? `A flat shipping charge of ₹${or(flat, '79')} applies to every order and is shown at checkout.`
            : 'Shipping charges depend on your location and the weight of your order, and are shown at checkout before you pay.';
    parts.push(section('Shipping charges', chargeLine));
    parts.push(
      section(
        'Payment and cash on delivery',
        cod === 'yes'
          ? `We accept UPI, cards, net banking and wallets, and cash on delivery${
              codMax.trim() ? ` for orders up to ₹${codMax.trim()}` : ''
            }. For cash on delivery, please keep the exact amount ready. We may confirm cash on delivery orders by phone or message before dispatch.`
          : 'We accept prepaid orders only (UPI, cards, net banking and wallets). Cash on delivery is not available.',
      ),
    );
    parts.push(
      section(
        'Tracking',
        'When your order ships, we send the courier name and tracking details by email or message so you can follow the delivery.',
      ),
    );
    parts.push(
      section(
        'Failed or refused deliveries',
        `If a delivery fails because the address was wrong or nobody was available after the courier's attempts, the parcel comes back to us. We can reship it once you confirm the details; the shipping charge for the second attempt may apply. Refused cash on delivery orders may lead to cash on delivery being turned off for future orders.`,
      ),
    );
    parts.push(
      section(
        'Damaged parcels',
        `If the parcel looks damaged or tampered with, please refuse it or record an unboxing video, and write to ${d.email} within 48 hours of delivery.`,
      ),
    );
    parts.push(grievance(b));
    parts.push(section('Contact', `${d.name}, ${d.address}. Email ${d.email}, phone ${d.phone}.`));
    return parts.join('\n\n');
  }, [b, area, processing, metro, rest, charges, threshold, flat, cod, codMax, international]);

  return (
    <Layout
      form={
        <>
          <BusinessFields value={b} onChange={setB} />
          <Text
            label="Where you deliver"
            value={area}
            onChange={setArea}
            placeholder="all of India"
            hint="Leave blank for all serviceable pin codes in India."
          />
          <Text
            label="Processing time (working days)"
            value={processing}
            onChange={setProcessing}
          />
          <Text label="Delivery to metro cities (days)" value={metro} onChange={setMetro} />
          <Text label="Delivery to rest of India (days)" value={rest} onChange={setRest} />
          <Choice
            label="Shipping charges"
            value={charges}
            onChange={setCharges}
            options={[
              { value: 'threshold', label: 'Free above an amount' },
              { value: 'free', label: 'Always free' },
              { value: 'flat', label: 'Flat charge' },
              { value: 'checkout', label: 'Calculated at checkout' },
            ]}
          />
          {charges === 'threshold' ? (
            <Text
              label="Free shipping from (₹)"
              value={threshold}
              onChange={setThreshold}
              inputMode="numeric"
            />
          ) : null}
          {charges === 'threshold' || charges === 'flat' ? (
            <Text label="Shipping charge (₹)" value={flat} onChange={setFlat} inputMode="numeric" />
          ) : null}
          <Choice
            label="Cash on delivery"
            value={cod}
            onChange={setCod}
            options={[
              { value: 'yes', label: 'Available' },
              { value: 'no', label: 'Prepaid only' },
            ]}
          />
          {cod === 'yes' ? (
            <Text
              label="COD up to (₹, optional)"
              value={codMax}
              onChange={setCodMax}
              inputMode="numeric"
              placeholder="No limit"
            />
          ) : null}
          <Choice
            label="International shipping"
            value={international}
            onChange={setInternational}
            options={[
              { value: 'no', label: 'India only' },
              { value: 'yes', label: 'Yes' },
            ]}
          />
        </>
      }
      output={<Output title="Your shipping policy" text={text} file="shipping-policy.txt" />}
    />
  );
}

/* --------------------------------- Privacy ---------------------------------- */

const TRACKERS = ['Google Analytics', 'Microsoft Clarity', 'Meta Pixel', 'Google Ads'];

export function PrivacyPolicyGenerator() {
  const [b, setB] = useState(EMPTY_BUSINESS);
  const [gateway, setGateway] = useState('');
  const [trackers, setTrackers] = useState<string[]>(['Google Analytics']);
  const [marketing, setMarketing] = useState<'yes' | 'no'>('yes');
  const [accounts, setAccounts] = useState<'yes' | 'no'>('yes');

  const text = useMemo(() => {
    const d = biz(b);
    const pay = or(gateway, '[payment gateway, e.g. Razorpay]');
    const parts: string[] = [`Privacy policy, ${d.name}`, `Last updated: ${today()}`];
    parts.push(
      `${d.name} ("we") runs ${d.site}. This policy explains what personal data we collect when you visit or shop with us, why, and the choices you have. We follow India's Digital Personal Data Protection Act, 2023 and the rules made under it.`,
    );
    parts.push(
      section(
        'What we collect',
        '- Contact and delivery details: name, email, phone number and shipping and billing address.',
        '- Order details: what you bought, how much you paid and your order history.',
        accounts === 'yes'
          ? '- Account details: your login email and password (stored only as a secure hash).'
          : '',
        '- Messages you send us, for example about an order or a return.',
        '- Technical data: IP address, browser and device type, and the pages you visit, collected through cookies.',
      ),
    );
    parts.push(
      section(
        'Payments',
        `Payments are processed by ${pay}. Your card, UPI and bank details are entered on their secure systems; we do not see or store your full card number or UPI PIN. We receive only the payment status and a reference.`,
      ),
    );
    parts.push(
      section(
        'Why we use it',
        '- To process, ship and support your orders, returns and refunds.',
        '- To send order confirmations, shipping updates and replies to your questions.',
        '- To prevent fraud and keep the store secure.',
        '- To keep tax and accounting records the law requires, such as GST invoices.',
        trackers.length ? '- To understand how the store is used and improve it.' : '',
        marketing === 'yes'
          ? '- To send offers and news by email, SMS or WhatsApp, only if you agreed. You can opt out at any time using the link in the message or by writing to us.'
          : '',
      ),
    );
    parts.push(
      section(
        'Who we share it with',
        'We share only what is needed with:',
        `- ${pay}, to take payments.`,
        '- Courier and logistics partners, to deliver your order (name, phone and address).',
        '- Our ecommerce platform and email or messaging providers, who store and send data for us.',
        ...trackers.map(
          (t) =>
            `- ${t}, for analytics${t.includes('Ads') || t.includes('Meta') ? ' and advertising' : ''}.`,
        ),
        '- Government authorities when the law requires it.',
        'We do not sell your personal data.',
      ),
    );
    parts.push(
      section(
        'Cookies',
        trackers.length
          ? `We use essential cookies to run the store (for example your cart and login). With your consent we also use ${trackers.join(', ')}. You can change your choice at any time from the cookie settings link on our site or in your browser settings.`
          : 'We use only essential cookies needed to run the store, for example to remember your cart and keep you logged in.',
      ),
    );
    parts.push(
      section(
        'How long we keep it',
        'We keep order and invoice records for as long as tax and accounting laws require. We keep other personal data while your account is active or as long as needed for the purposes above, and then delete it.',
      ),
    );
    parts.push(
      section(
        'Your rights',
        `You can ask to see the personal data we hold about you, correct or update it, or delete it where we are not required to keep it. You can withdraw consent for marketing at any time, and you can nominate someone to exercise these rights for you. Write to ${d.email}. We reply within a reasonable time and in any case within the time the law sets.`,
      ),
    );
    parts.push(
      section(
        'Children',
        'Our store is meant for adults. We do not knowingly collect personal data from anyone under 18 without a parent or guardian’s consent.',
      ),
    );
    parts.push(
      section(
        'Security',
        'We use HTTPS on every page and limit access to personal data to people who need it. No online service is perfectly secure; if we learn of a breach that affects you, we will tell you and the authorities as the law requires.',
      ),
    );
    parts.push(
      section(
        'Changes to this policy',
        'We may update this policy. The date at the top shows the latest version.',
      ),
    );
    parts.push(grievance(b));
    parts.push(section('Contact', `${d.name}, ${d.address}. Email ${d.email}, phone ${d.phone}.`));
    return parts.join('\n\n');
  }, [b, gateway, trackers, marketing, accounts]);

  return (
    <Layout
      form={
        <>
          <BusinessFields value={b} onChange={setB} />
          <Text
            label="Payment gateway"
            value={gateway}
            onChange={setGateway}
            placeholder="Razorpay"
          />
          <Choice
            label="Customer accounts"
            value={accounts}
            onChange={setAccounts}
            options={[
              { value: 'yes', label: 'Customers can create an account' },
              { value: 'no', label: 'Guest checkout only' },
            ]}
          />
          <Choice
            label="Marketing messages"
            value={marketing}
            onChange={setMarketing}
            options={[
              { value: 'yes', label: 'Yes, with consent' },
              { value: 'no', label: 'No marketing' },
            ]}
          />
          <Checks
            legend="Analytics and ads tools you use"
            options={TRACKERS}
            value={trackers}
            onChange={setTrackers}
          />
        </>
      }
      output={<Output title="Your privacy policy" text={text} file="privacy-policy.txt" />}
    />
  );
}
