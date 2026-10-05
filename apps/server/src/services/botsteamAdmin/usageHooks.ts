import type { ModelRuntimeHooks } from '@lobechat/model-runtime';
import { TRPCError } from '@trpc/server';
import { and, eq, sql } from 'drizzle-orm';

import {
  botsteamCustomerPlans,
  botsteamPlans,
  botsteamUsageMonthly,
} from '@/database/schemas';
import type { LobeChatDatabase } from '@/database/type';

const monthKey = () => new Date().toISOString().slice(0, 7);

export const createBotsTeamUsageHooks = (
  db: LobeChatDatabase,
  userId: string,
): Pick<ModelRuntimeHooks, 'beforeChat' | 'onChatFinal'> => ({
  beforeChat: async () => {
    const [subscription] = await db
      .select({
        messagesPerMonth: botsteamPlans.messagesPerMonth,
        status: botsteamCustomerPlans.status,
        trialEndsAt: botsteamCustomerPlans.trialEndsAt,
      })
      .from(botsteamCustomerPlans)
      .innerJoin(botsteamPlans, eq(botsteamCustomerPlans.planId, botsteamPlans.id))
      .where(eq(botsteamCustomerPlans.userId, userId))
      .limit(1);

    if (subscription?.status === 'suspended') {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'BOTSTEAM_ACCOUNT_SUSPENDED' });
    }

    if (
      subscription?.status === 'trial' &&
      subscription.trialEndsAt &&
      subscription.trialEndsAt.getTime() < Date.now()
    ) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'BOTSTEAM_TRIAL_EXPIRED' });
    }

    const month = monthKey();
    const [usage] = await db
      .select({ messageCount: botsteamUsageMonthly.messageCount })
      .from(botsteamUsageMonthly)
      .where(
        and(
          eq(botsteamUsageMonthly.userId, userId),
          eq(botsteamUsageMonthly.month, month),
        ),
      )
      .limit(1);

    if (
      subscription &&
      (usage?.messageCount || 0) >= subscription.messagesPerMonth
    ) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'BOTSTEAM_MONTHLY_MESSAGE_LIMIT' });
    }

    await db
      .insert(botsteamUsageMonthly)
      .values({ month, messageCount: 1, userId })
      .onConflictDoUpdate({
        set: {
          messageCount: sql`${botsteamUsageMonthly.messageCount} + 1`,
          updatedAt: new Date(),
        },
        target: [botsteamUsageMonthly.userId, botsteamUsageMonthly.month],
      });
  },

  onChatFinal: async (data) => {
    const usage = data.usage as
      | {
          cost?: number;
          inputTextTokens?: number;
          outputTextTokens?: number;
          totalInputTokens?: number;
          totalOutputTokens?: number;
        }
      | undefined;
    if (!usage) return;

    const cost = Number(usage.cost || 0);
    const inputTokens = usage.totalInputTokens ?? usage.inputTextTokens ?? 0;
    const outputTokens = usage.totalOutputTokens ?? usage.outputTextTokens ?? 0;
    const month = monthKey();

    await db
      .insert(botsteamUsageMonthly)
      .values({ aiCostUsd: cost, inputTokens, month, outputTokens, userId })
      .onConflictDoUpdate({
        set: {
          aiCostUsd: sql`${botsteamUsageMonthly.aiCostUsd} + ${cost}`,
          inputTokens: sql`${botsteamUsageMonthly.inputTokens} + ${inputTokens}`,
          outputTokens: sql`${botsteamUsageMonthly.outputTokens} + ${outputTokens}`,
          updatedAt: new Date(),
        },
        target: [botsteamUsageMonthly.userId, botsteamUsageMonthly.month],
      });
  },
});
