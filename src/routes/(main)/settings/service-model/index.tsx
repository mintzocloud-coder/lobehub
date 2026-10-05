'use client';

import { Flexbox } from '@lobehub/ui';
import Image from 'next/image';

const Page = () => (
  <Flexbox align={'center'} gap={8} justify={'center'} padding={40} width={'100%'}>
    <Image alt="BotsTeam" height={52} src="/branding/mascot.png" width={52} />
    <h2 style={{ margin: 0 }}>Models are managed by BotsTeam</h2>
    <p style={{ margin: 0, opacity: 0.65, textAlign: 'center' }}>
      BotsTeam AI automatically uses the provider and default model selected by your administrator.
    </p>
  </Flexbox>
);

export default Page;
