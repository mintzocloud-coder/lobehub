import type { SQL } from 'drizzle-orm';
import { and, eq } from 'drizzle-orm';

import { botsteamAdminProviders } from '@/database/schemas';
import type { LobeChatDatabase } from '@/database/type';
import { KeyVaultsGateKeeper } from '@/server/modules/KeyVaultsEncrypt';

export interface BotsTeamManagedProviderResolution {
  defaultModel?: string;
  keyVaults: Record<string, unknown>;
  providerId: string;
  runtimeProvider: string;
  settings: Record<string, unknown>;
}

const decryptKeyVaults = async (encrypted?: string | null) => {
  if (!encrypted) return {};
  const gateKeeper = await KeyVaultsGateKeeper.initWithEnvKey();
  const result = await gateKeeper.decrypt(encrypted);
  if (!result.wasAuthentic || !result.plaintext) return {};

  return JSON.parse(result.plaintext) as Record<string, unknown>;
};

export const resolveBotsTeamManagedProvider = async (
  db: LobeChatDatabase,
  requestedProvider?: string,
): Promise<BotsTeamManagedProviderResolution | null> => {
  const findOne = async (where: SQL<unknown> | undefined) => {
    const [row] = await db.select().from(botsteamAdminProviders).where(where).limit(1);
    return row;
  };

  const exact = requestedProvider
    ? await findOne(
        and(
          eq(botsteamAdminProviders.providerId, requestedProvider),
          eq(botsteamAdminProviders.enabled, true),
        ),
      )
    : undefined;

  const row =
    exact ??
    (await findOne(
      and(
        eq(botsteamAdminProviders.isDefault, true),
        eq(botsteamAdminProviders.enabled, true),
      ),
    ));

  if (!row) return null;

  const settings = (row.settings || {}) as Record<string, unknown>;
  return {
    defaultModel: row.defaultModel || undefined,
    keyVaults: await decryptKeyVaults(row.keyVaults),
    providerId: row.providerId,
    runtimeProvider:
      typeof settings.sdkType === 'string' && settings.sdkType ? settings.sdkType : row.providerId,
    settings,
  };
};
