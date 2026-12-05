import type { ReactNode } from 'react';
import { OnlineStoreHeader } from './tabs';

export default async function OnlineStoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  return (
    <>
      <OnlineStoreHeader storeId={storeId} />
      <div className="mt-6">{children}</div>
    </>
  );
}
