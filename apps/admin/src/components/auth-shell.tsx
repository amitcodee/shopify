import { FREE_TEMPLATE_COUNT } from '@repo/contracts';
import type { ReactNode } from 'react';
import { marketingUrl } from '@/lib/storefront';
import { Logo } from './logo';

/** True statements about the product (checked against the code); no figures we cannot back. */
const POINTS = [
  {
    title: `${FREE_TEMPLATE_COUNT} free storefront templates`,
    body: 'Choose a design for your industry and make it your own.',
  },
  {
    title: 'Get paid your way',
    body: 'Your own Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal account, or cash on delivery.',
  },
  {
    title: 'One admin for everything',
    body: 'Orders, products, stock, customers and discounts in one place.',
  },
];

function Check() {
  return (
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#76e58d] text-[#06281b]">
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="h-3 w-3"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m4.5 10.5 3.5 3.5 7.5-8" />
      </svg>
    </span>
  );
}

const footLink =
  'rounded hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

/** Signed-out pages: a photo panel on wide screens beside an uncarded form. */
export function AuthShell({ children }: { children: ReactNode }) {
  const site = marketingUrl();
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[46%] max-w-[680px] flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex xl:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/marketing/packing-orders.webp"
          alt=""
          width={1500}
          height={1000}
          decoding="async"
          fetchPriority="high"
          className="auth-photo absolute inset-0 h-full w-full object-cover object-[45%_center]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_23_32/0.7)_0%,rgb(2_6_12/0.15)_35%,rgb(3_32_29/0.88)_70%,rgb(3_23_32/0.98)_100%)]"
        />
        <div className="relative flex items-center justify-between">
          <a
            href={site}
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Logo onDark className="h-10" />
          </a>
          <a
            href={site}
            className="group flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden className="transition-transform group-hover:-translate-x-0.5">
              ←
            </span>
            Back to website
          </a>
        </div>
        <div className="auth-rise relative">
          <p className="max-w-md text-[34px] leading-[1.12] font-semibold tracking-tight">
            Your online store, ready in minutes.
          </p>
          <ul className="mt-8 max-w-md space-y-4">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <Check />
                <span>
                  <span className="block text-[15px] font-semibold">{p.title}</span>
                  <span className="block text-sm leading-6 text-white/70">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-canvas">
        <header className="flex items-center justify-between px-6 pt-6 lg:hidden">
          <a href={site} className="flex items-center gap-2.5">
            <Logo className="h-9" />
          </a>
          <a href={site} className={`text-sm text-slate-500 ${footLink}`}>
            Back to website
          </a>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-9 sm:px-6 sm:py-12">
          <div className="auth-rise w-full max-w-[460px] rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-8 [animation-delay:80ms]">
            {children}
          </div>
        </main>
        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-6 pb-6 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} MakeeShop</span>
          <a href={`${site}/legal/terms`} className={footLink}>
            Terms
          </a>
          <a href={`${site}/legal/privacy`} className={footLink}>
            Privacy
          </a>
          <a href={`${site}/contact`} className={footLink}>
            Help
          </a>
        </footer>
      </div>
    </div>
  );
}
