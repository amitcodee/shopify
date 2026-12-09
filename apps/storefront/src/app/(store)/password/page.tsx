import { redirect } from 'next/navigation';
import { getShop } from '@/lib/shop';

/**
 * Locked store pages send visitors here. While the store is locked the root layout renders the
 * password form instead of this page, so this page itself renders nothing; once the visitor is
 * in (or protection is off) it goes home. Redirecting home unconditionally made the two pages
 * send visitors back and forth forever.
 */
export default async function PasswordPage() {
  const shop = await getShop();
  if (shop?.locked) return null;
  redirect('/');
}
