import { type CustomerAddress, indianStateName } from '@repo/contracts';

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });

export function AddressText({ address: a }: { address: CustomerAddress }) {
  return (
    <address className="leading-relaxed not-italic">
      <span className="font-medium text-zinc-900">{a.name}</span>
      <br />
      {a.line1}
      {a.line2 ? `, ${a.line2}` : ''}
      <br />
      {a.city}
      {a.region ? `, ${a.country === 'IN' ? indianStateName(a.region) : a.region}` : ''}{' '}
      {a.postalCode}
      <br />
      {countryName.of(a.country) ?? a.country}
      <br />
      <span className="text-zinc-500">Mobile: {a.phone}</span>
    </address>
  );
}
