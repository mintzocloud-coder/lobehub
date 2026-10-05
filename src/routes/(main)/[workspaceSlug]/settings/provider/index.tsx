'use client';

import { Flexbox, Text } from '@lobehub/ui';

const WorkspaceProviderSetting = () => (
  <Flexbox align={'center'} gap={8} justify={'center'} padding={40} width={'100%'}>
    <Text as={'h2'} style={{ margin: 0 }}>Providers are managed by BotsTeam</Text>
    <Text type={'secondary'}>No workspace API key or provider setup is required.</Text>
  </Flexbox>
);

WorkspaceProviderSetting.displayName = 'WorkspaceProviderSetting';

export default WorkspaceProviderSetting;
