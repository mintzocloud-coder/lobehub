'use client';

import { Flexbox, Text } from '@lobehub/ui';
import Image from 'next/image';

const Page = () => (
  <Flexbox align={'center'} gap={8} justify={'center'} padding={40} width={'100%'}>
    <Image alt="BotsTeam" height={52} src="/branding/mascot.png" width={52} />
    <Text as={'h2'} style={{ margin: 0 }}>
      Models are managed by BotsTeam
    </Text>
    <Text type={'secondary'}>
      BotsTeam AI automatically uses the provider and default model selected by your administrator.
    </Text>
  </Flexbox>
);

export default Page;
