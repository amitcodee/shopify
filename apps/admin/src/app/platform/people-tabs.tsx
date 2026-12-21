import { ViewTabs } from '@/components/ui';

/** Switches between MakeeShop's own people and the shoppers of merchants' stores. */
export function PeopleTabs({ active }: { active: 'users' | 'leads' | 'customers' }) {
  return (
    <div className="mb-4">
      <ViewTabs
        label="Whose data"
        items={[
          { label: 'MakeeShop users', href: '/platform/users', active: active === 'users' },
          { label: 'Sales leads', href: '/platform/leads', active: active === 'leads' },
          {
            label: 'Store customers',
            href: '/platform/customers',
            active: active === 'customers',
          },
        ]}
      />
    </div>
  );
}
