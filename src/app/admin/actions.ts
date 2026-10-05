'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

import {
  botsteamAdminProviders,
  botsteamCustomerPlans,
  botsteamPlans,
  users,
} from '@/database/schemas';
import { KeyVaultsGateKeeper } from '@/server/modules/KeyVaultsEncrypt';

import { requireBotsTeamAdmin } from './_lib';

const value = (form: FormData, key: string) => String(form.get(key) || '').trim();

export const saveProvider = async (form: FormData) => {
  const { db } = await requireBotsTeamAdmin();
  const providerId = value(form, 'providerId');
  if (!['openai', 'vertexai'].includes(providerId)) throw new Error('Unsupported provider');

  const credential = value(form, 'credential');
  const region = value(form, 'region');
  const baseURL = value(form, 'baseURL');
  const isDefault = form.get('isDefault') === 'on';
  const enabled = form.get('enabled') === 'on';

  let encrypted: string | undefined;
  if (credential) {
    const keyVaults =
      providerId === 'vertexai'
        ? { apiKey: credential, region: region || undefined }
        : { apiKey: credential, baseURL: baseURL || undefined };
    const gateKeeper = await KeyVaultsGateKeeper.initWithEnvKey();
    encrypted = await gateKeeper.encrypt(JSON.stringify(keyVaults));
  }

  if (isDefault) await db.update(botsteamAdminProviders).set({ isDefault: false });

  const [existing] = await db
    .select({ id: botsteamAdminProviders.id })
    .from(botsteamAdminProviders)
    .where(eq(botsteamAdminProviders.providerId, providerId))
    .limit(1);

  const record = {
    authType: 'api_key',
    defaultModel: value(form, 'defaultModel') || null,
    enabled,
    isDefault,
    label: value(form, 'label') || providerId,
    providerId,
    settings: {},
    updatedAt: new Date(),
    ...(encrypted ? { keyVaults: encrypted } : {}),
  };

  if (existing) {
    await db
      .update(botsteamAdminProviders)
      .set(record)
      .where(eq(botsteamAdminProviders.id, existing.id));
  } else {
    await db.insert(botsteamAdminProviders).values(record);
  }

  revalidatePath('/admin');
};

export const savePlan = async (form: FormData) => {
  const { db } = await requireBotsTeamAdmin();
  const id = value(form, 'id').toLowerCase();
  if (!id) throw new Error('Plan id required');

  const payload = {
    agentsCount: Number(value(form, 'agentsCount') || 0),
    enabled: form.get('enabled') === 'on',
    messagesPerMonth: Number(value(form, 'messagesPerMonth') || 0),
    name: value(form, 'name') || id,
    priceInr: Number(value(form, 'priceInr') || 0),
  };

  await db
    .insert(botsteamPlans)
    .values({ id, ...payload })
    .onConflictDoUpdate({
      set: { ...payload, updatedAt: new Date() },
      target: botsteamPlans.id,
    });

  revalidatePath('/admin');
};

export const updateCustomer = async (form: FormData) => {
  const { db } = await requireBotsTeamAdmin();
  const userId = value(form, 'userId');
  const planId = value(form, 'planId');
  const status = value(form, 'status') || 'trial';
  const extendDays = Number(value(form, 'extendDays') || 0);

  if (!userId || !planId) throw new Error('Customer and plan are required');
  if (!['trial', 'paid', 'suspended'].includes(status)) throw new Error('Invalid status');

  if (status === 'suspended') {
    await db
      .update(users)
      .set({ banned: true, banReason: 'Suspended by BotsTeam admin' })
      .where(eq(users.id, userId));
  } else {
    await db
      .update(users)
      .set({ banned: false, banExpires: null, banReason: null })
      .where(eq(users.id, userId));
  }

  const [current] = await db
    .select({ trialEndsAt: botsteamCustomerPlans.trialEndsAt })
    .from(botsteamCustomerPlans)
    .where(eq(botsteamCustomerPlans.userId, userId))
    .limit(1);

  const trialEndsAt =
    extendDays > 0
      ? new Date((current?.trialEndsAt?.getTime() || Date.now()) + extendDays * 86_400_000)
      : current?.trialEndsAt || (status === 'trial' ? new Date(Date.now() + 7 * 86_400_000) : null);

  await db
    .insert(botsteamCustomerPlans)
    .values({ planId, status, trialEndsAt, userId })
    .onConflictDoUpdate({
      set: { planId, status, trialEndsAt, updatedAt: new Date() },
      target: botsteamCustomerPlans.userId,
    });

  revalidatePath('/admin');
};
