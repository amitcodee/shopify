import { requireAccount } from '@/lib/account';
import { EmptyCard, OrderList, PageHeading } from '../order-list';

export const metadata = { title: 'My orders', robots: { index: false, follow: false } };

export default async function OrdersPage() {
  const { account } = await requireAccount(true);
  return (
    <>
      <PageHeading
        title="My orders"
        intro="Track deliveries, download invoices and request returns."
      />
      {account.orders.length === 0 ? (
        <EmptyCard
          title="No orders yet"
          text="Your orders will appear here as soon as you place one."
          href="/collections/all"
          cta="Start shopping"
        />
      ) : (
        <OrderList orders={account.orders} />
      )}
    </>
  );
}
