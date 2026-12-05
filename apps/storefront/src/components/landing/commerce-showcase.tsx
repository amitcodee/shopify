'use client';
/* eslint-disable @next/next/no-html-link-for-pages -- marketing routes require a full navigation. */
import { useState } from 'react';
import { Icon, type IconName } from './icons';
import { Photo, type PhotoName } from './photos';

type Story = {
  label: string;
  icon: IconName;
  photo: PhotoName;
  position: string;
  title: string;
  href: string;
  link: string;
};

export function CommerceShowcase({ template }: { template?: { id: string; name: string } }) {
  const stories: Story[] = [
    {
      label: 'Storefront',
      icon: 'layout',
      photo: 'boutique-interior',
      position: '52% 53%',
      title: 'Your shop, in your own style.',
      href: template ? `/templates/${template.id}` : '/templates',
      link: template ? `Explore the ${template.name} template` : 'Explore storefront templates',
    },
    {
      label: 'Payments',
      icon: 'card',
      photo: 'card-payment',
      position: '50% 52%',
      title: 'Give shoppers a choice at checkout.',
      href: '/features/payments',
      link: 'Explore payment options',
    },
    {
      label: 'Fulfillment',
      icon: 'box',
      photo: 'packing-orders',
      position: '52% 38%',
      title: 'From a new order to a packed parcel.',
      href: '/features/orders',
      link: 'Explore order management',
    },
  ];
  const [selected, setSelected] = useState(0);
  const story = stories[selected]!;
  return (
    <div className="commerce-showcase min-w-0 overflow-hidden rounded-xl bg-[#102c25] text-white">
      <div
        id="commerce-story"
        className="relative isolate flex aspect-[1.38] min-h-68 items-end overflow-hidden sm:min-h-80 lg:aspect-auto lg:h-[clamp(25rem,33vw,32rem)]"
      >
        <div className="absolute inset-0 -z-20">
          <Photo key={story.photo} name={story.photo} position={story.position} priority />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(4,20,16,.92),rgba(4,20,16,.50)_28%,transparent_64%)]"
        />
        <div className="px-5 pt-20 pb-6 sm:px-8 sm:pb-8" aria-live="polite" aria-atomic="true">
          <h2 className="max-w-[17em] font-[family-name:var(--font-display)] text-[clamp(1.65rem,2.8vw,2.9rem)] leading-[1.05] tracking-tight text-balance">
            {story.title}
          </h2>
          <a
            className="mt-3 inline-flex min-h-8 items-center gap-2 rounded text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white focus-visible:outline-2"
            href={story.href}
          >
            {story.link} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <div
        role="group"
        aria-label="Explore commerce features"
        className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/20"
      >
        {stories.map((item, i) => (
          <button
            type="button"
            key={item.label}
            aria-pressed={i === selected}
            aria-controls="commerce-story"
            onClick={() => setSelected(i)}
            className={`flex min-h-14 items-center justify-center gap-1.5 px-1 text-xs font-semibold transition-colors focus-visible:-outline-offset-4 focus-visible:outline-2 sm:gap-2 sm:text-sm ${i === selected ? 'bg-[#b9f69a] text-[#113423]' : 'bg-[#102c25] text-white hover:bg-[#214538]'}`}
          >
            <Icon name={item.icon} className="size-4" />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
