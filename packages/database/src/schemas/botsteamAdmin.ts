import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { timestamps, timestamptz } from './_helpers';
import { users } from './user';

export const botsteamAdminProviders = pgTable(
  'botsteam_admin_providers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    providerId: varchar('provider_id', { length: 64 }).notNull(),
    label: text('label').notNull(),
    authType: varchar('auth_type', { length: 32 }).notNull().default('api_key'),
    enabled: boolean('enabled').notNull().default(true),
    isDefault: boolean('is_default').notNull().default(false),
    defaultModel: varchar('default_model', { length: 150 }),
    keyVaults: text('key_vaults'),
    settings: jsonb('settings').$type<Record<string, unknown>>().default({}).notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('botsteam_admin_providers_provider_id_unique').on(t.providerId),
    index('botsteam_admin_providers_default_idx').on(t.isDefault, t.enabled),
  ],
);

export const botsteamPlans = pgTable('botsteam_plans', {
  id: varchar('id', { length: 32 }).primaryKey(),
  name: text('name').notNull(),
  priceInr: integer('price_inr').notNull().default(0),
  messagesPerMonth: integer('messages_per_month').notNull(),
  agentsCount: integer('agents_count').notNull(),
  enabled: boolean('enabled').notNull().default(true),
  ...timestamps,
});

export const botsteamCustomerPlans = pgTable(
  'botsteam_customer_plans',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    planId: varchar('plan_id', { length: 32 })
      .notNull()
      .references(() => botsteamPlans.id),
    status: varchar('status', { length: 20 }).notNull().default('trial'),
    trialEndsAt: timestamptz('trial_ends_at'),
    currentPeriodStart: timestamptz('current_period_start'),
    currentPeriodEnd: timestamptz('current_period_end'),
    ...timestamps,
  },
  (t) => [index('botsteam_customer_plans_status_idx').on(t.status)],
);

export const botsteamUsageMonthly = pgTable(
  'botsteam_usage_monthly',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    month: varchar('month', { length: 7 }).notNull(),
    messageCount: integer('message_count').notNull().default(0),
    aiCostUsd: numeric('ai_cost_usd', { mode: 'number', precision: 14, scale: 8 })
      .notNull()
      .default(0),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('botsteam_usage_monthly_user_month_unique').on(t.userId, t.month),
    index('botsteam_usage_monthly_month_idx').on(t.month),
  ],
);

export type BotsTeamAdminProvider = typeof botsteamAdminProviders.$inferSelect;
export type BotsTeamPlan = typeof botsteamPlans.$inferSelect;
export type BotsTeamCustomerPlan = typeof botsteamCustomerPlans.$inferSelect;
