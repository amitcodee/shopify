import { THEME_INDUSTRIES } from '@repo/contracts';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/form';
import { TopBar } from '@/components/top-bar';
import { getCurrentUser, getStartTemplate } from '@/lib/session';
import { createStoreAction } from './actions';
import { OnboardingWizard } from './wizard';

export const metadata = { title: 'Set up your store' };

// Stores live at <address>.<this>; locally the storefront also needs its port.
const storefrontDomain = process.env.STOREFRONT_ROOT_DOMAIN ?? 'localhost:3200';

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user.emailVerified) redirect('/verify-email');
  const startTemplate = await getStartTemplate();
  const startIndustry = THEME_INDUSTRIES.some((i) => i.id === startTemplate?.industry)
    ? (startTemplate?.industry ?? '')
    : '';
  return (
    <div className="min-h-dvh bg-slate-50">
      <TopBar user={user} />
      <ActionForm action={createStoreAction} className="contents">
        {startTemplate ? <input type="hidden" name="template" value={startTemplate.id} /> : null}
        <OnboardingWizard
          domain={storefrontDomain}
          email={user.email}
          startIndustry={startIndustry}
          startTemplateName={startTemplate?.name ?? null}
        />
      </ActionForm>
    </div>
  );
}
