import { getSignupClaim } from '@/lib/shop';
import { AuthCard } from '../../auth-card';
import { ConfirmEmail } from '../../forms';

export const metadata = { title: 'Confirm your email', robots: { index: false } };

export default async function ActivatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <AuthCard title="Confirm your email">
      <ConfirmEmail token={token} signedUpHere={(await getSignupClaim()) !== null} />
    </AuthCard>
  );
}
