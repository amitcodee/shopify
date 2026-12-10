import type { CustomerWishlist } from '@repo/contracts';
import { ProductCardLink } from '@/components/product-grid';
import { sf } from '@/lib/api';
import { requireAccount } from '@/lib/account';
import { getShop } from '@/lib/shop';
import { removeFromWishlistAction } from '../actions';
import { EmptyCard, PageHeading } from '../order-list';

export const metadata = { title: 'Wishlist', robots: { index: false, follow: false } };

export default async function WishlistPage() {
  const { customerToken } = await requireAccount();
  const [shop, wishlist] = await Promise.all([
    getShop(),
    sf<CustomerWishlist>('/customers/me/wishlist', { customerToken }),
  ]);
  if (!shop) return null;
  const hidden = wishlist.productIds.length - wishlist.items.length;

  return (
    <>
      <PageHeading
        title="Wishlist"
        intro="Products you saved for later. Tap the heart on any product to add it here."
      />
      {wishlist.items.length === 0 ? (
        <EmptyCard
          title="Your wishlist is empty"
          text="Save products you like with the heart button and find them here any time."
          href="/collections/all"
          cta="Browse products"
        />
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
          {wishlist.items.map((p) => (
            <li key={p.id} className="flex flex-col">
              <div className="flex-1">
                <ProductCardLink
                  product={p}
                  currency={shop.currency}
                  theme={shop.theme.settings}
                  sizes="(min-width: 1024px) 18rem, (min-width: 640px) 30vw, 45vw"
                />
              </div>
              <form action={removeFromWishlistAction.bind(null, p.id)} className="mt-2">
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center gap-1.5 text-sm text-zinc-600 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900 hover:decoration-current"
                  aria-label={`Remove ${p.title} from wishlist`}
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <p className="mt-8 text-sm text-zinc-500">
          {hidden} saved {hidden === 1 ? 'product is' : 'products are'} not available right now.
        </p>
      ) : null}
    </>
  );
}
