'use client';

import { Flexbox } from '@lobehub/ui';

const WorkspaceProviderSetting = () => (
  <Flexbox align={'center'} gap={8} justify={'center'} padding={40} width={'100%'}>
    <h2 style={{ margin: 0 }}>Providers are managed by BotsTeam</h2>
    <p style={{ margin: 0, opacity: 0.65 }}>No workspace API key or provider setup is required.</p>
  </Flexbox>
);

WorkspaceProviderSetting.displayName = 'WorkspaceProviderSetting';

export default WorkspaceProviderSetting;
