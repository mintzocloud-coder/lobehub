'use client';

import { Flexbox, Text } from '@lobehub/ui';
import Image from 'next/image';
import { memo } from 'react';

const ManagedProviderNotice = memo(() => (
  <Flexbox align={'center'} gap={8} justify={'center'} padding={40} width={'100%'}>
    <Image alt="BotsTeam" height={52} src="/branding/mascot.png" width={52} />
    <Text as={'h2'} style={{ margin: 0 }}>
      Providers are managed by BotsTeam
    </Text>
    <Text type={'secondary'}>
      Your business account is already connected to BotsTeam AI. No API key or provider setup is
      required.
    </Text>
  </Flexbox>
));

ManagedProviderNotice.displayName = 'ManagedProviderNotice';

export const ProviderLayout = ManagedProviderNotice;
export const ProviderDetailPage = ManagedProviderNotice;

const ProviderPage = ManagedProviderNotice;

export default ProviderPage;
