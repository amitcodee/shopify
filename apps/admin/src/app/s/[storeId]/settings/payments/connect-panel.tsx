'use client';

import type { ReactNode } from 'react';
import { SheetButton } from '@/components/sheet';

/**
 * One click to connect: opens the gateway's API keys page in a new tab and the keys form in a
 * side sheet over this page, so the merchant only copies and pastes. Updating saved keys just
 * opens the sheet.
 */
export function ConnectPanel({
  label,
  keysUrl,
  connected,
  children,
}: {
  label: string;
  keysUrl: string;
  connected: boolean;
  children: ReactNode;
}) {
  return (
    <SheetButton
      label={connected ? 'Update keys' : `Connect ${label}`}
      icon={connected ? undefined : 'external'}
      variant={connected ? 'secondary' : 'primary'}
      fullWidth
      openUrl={connected ? undefined : keysUrl}
      title={connected ? `${label} keys` : `Connect ${label}`}
      description={
        connected
          ? 'Paste new keys to replace the saved ones.'
          : `We opened your ${label} dashboard in a new tab. Copy your API keys from there and paste them here.`
      }
    >
      <div className="space-y-5">{children}</div>
    </SheetButton>
  );
}
