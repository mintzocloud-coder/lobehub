import { and, count, desc, eq, gt } from 'drizzle-orm';
import Image from 'next/image';

import {
  botsteamAdminProviders,
  botsteamCustomerPlans,
  botsteamPlans,
  botsteamUsageMonthly,
  users,
} from '@/database/schemas';

import { requireBotsTeamAdmin } from './_lib';
import { savePlan, saveProvider, updateCustomer } from './actions';

const card = {
  background: 'var(--lobe-color-bg-container, #fff)',
  border: '1px solid var(--lobe-color-border-secondary, #e8e8e8)',
  borderRadius: 16,
  padding: 20,
} as const;

const input = {
  background: 'transparent',
  border: '1px solid var(--lobe-color-border, #d9d9d9)',
  borderRadius: 9,
  color: 'inherit',
  padding: '9px 11px',
  width: '100%',
} as const;

export default async function BotsTeamAdminPage() {
  const { db } = await requireBotsTeamAdmin();
  const month = new Date().toISOString().slice(0, 7);

  const [providers, plans, customers, totalRow, trialRow, usageRows, subscriptionRows] =
    await Promise.all([
    db.select().from(botsteamAdminProviders).orderBy(desc(botsteamAdminProviders.isDefault)),
    db.select().from(botsteamPlans).orderBy(botsteamPlans.priceInr),
    db
      .select({
        createdAt: users.createdAt,
        email: users.email,
        fullName: users.fullName,
        planId: botsteamCustomerPlans.planId,
        status: botsteamCustomerPlans.status,
        trialEndsAt: botsteamCustomerPlans.trialEndsAt,
        userId: users.id,
      })
      .from(users)
      .leftJoin(botsteamCustomerPlans, eq(users.id, botsteamCustomerPlans.userId))
      .orderBy(desc(users.createdAt))
      .limit(100),
    db.select({ value: count() }).from(users),
    db
      .select({ value: count() })
      .from(botsteamCustomerPlans)
      .where(
        and(
          eq(botsteamCustomerPlans.status, 'trial'),
          gt(botsteamCustomerPlans.trialEndsAt, new Date()),
        ),
      ),
    db
      .select({
        aiCostUsd: botsteamUsageMonthly.aiCostUsd,
        messageCount: botsteamUsageMonthly.messageCount,
        userId: botsteamUsageMonthly.userId,
      })
      .from(botsteamUsageMonthly)
      .where(eq(botsteamUsageMonthly.month, month)),
    db
      .select({
        priceInr: botsteamPlans.priceInr,
        status: botsteamCustomerPlans.status,
      })
      .from(botsteamCustomerPlans)
      .innerJoin(botsteamPlans, eq(botsteamCustomerPlans.planId, botsteamPlans.id)),
  ]);

  const usage = new Map(usageRows.map((row) => [row.userId, row]));
  const totalCost = usageRows.reduce((sum, row) => sum + Number(row.aiCostUsd || 0), 0);
  const paidSubscriptions = subscriptionRows.filter((subscription) => subscription.status === 'paid');
  const revenue = paidSubscriptions.reduce(
    (sum, subscription) => sum + subscription.priceInr,
    0,
  );

  return (
    <main
      style={{
        fontFamily: 'Inter, system-ui, sans-serif',
        margin: '0 auto',
        maxWidth: 1500,
        padding: '28px 24px 60px',
      }}
    >
      <header
        style={{
          alignItems: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          justifyContent: 'space-between',
          marginBottom: 28,
        }}
      >
        <div style={{ alignItems: 'center', display: 'flex', gap: 14 }}>
          <Image
            alt="BotsTeam"
            height={42}
            src="/branding/logo.svg"
            style={{ height: 42, objectFit: 'contain', width: 'auto' }}
            width={180}
          />
          <div>
            <h1 style={{ fontSize: 28, margin: 0 }}>BotsTeam Admin</h1>
            <p style={{ margin: '4px 0 0', opacity: 0.65 }}>
              Providers, customers, plans, limits and AI cost
            </p>
          </div>
        </div>
        <a href="https://botsteam.in" rel="noreferrer" style={{ color: 'inherit' }} target="_blank">
          botsteam.in
        </a>
      </header>

      <section
        style={{
          display: 'grid',
          gap: 14,
          gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
          marginBottom: 22,
        }}
      >
        {[
          ['Total customers', totalRow[0]?.value || 0],
          ['Active trials', trialRow[0]?.value || 0],
          ['Paid customers', paidSubscriptions.length],
          ['Monthly revenue', `₹${revenue.toLocaleString('en-IN')}`],
        ].map(([label, value]) => (
          <div key={String(label)} style={card}>
            <div style={{ fontSize: 13, opacity: 0.62 }}>{label}</div>
            <div style={{ fontSize: 30, fontWeight: 700, marginTop: 7 }}>{value}</div>
          </div>
        ))}
      </section>

      <section style={{ ...card, marginBottom: 22 }}>
        <div
          style={{
            alignItems: 'center',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>AI cost tracking</h2>
            <p style={{ marginBottom: 0, opacity: 0.65 }}>
              Current month ({month}), recorded from AI runtime usage.
            </p>
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>${totalCost.toFixed(4)}</div>
        </div>
      </section>

      <section style={{ ...card, marginBottom: 22 }}>
        <h2 style={{ marginTop: 0 }}>Provider Management</h2>
        <p style={{ opacity: 0.68 }}>
          BotsTeam runs in managed-provider mode. Customers never need to add provider credentials.
          Stored secrets are encrypted with the existing KEY_VAULTS_SECRET.
        </p>
        <div
          style={{
            display: 'grid',
            gap: 16,
            gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))',
          }}
        >
          {[
            {
              authType: 'API key',
              id: 'openai',
              label: 'OpenAI API',
              model: 'gpt-5.6',
              placeholder: 'sk-...',
            },
            {
              authType: 'Service account JSON',
              id: 'vertexai',
              label: 'Vertex AI',
              model: 'gemini-3-flash-preview',
              placeholder: 'Paste Google service-account JSON',
            },
          ].map((preset) => {
            const current = providers.find((provider) => provider.providerId === preset.id);
            return (
              <form
                action={saveProvider}
                key={preset.id}
                style={{
                  border: '1px solid var(--lobe-color-border-secondary, #e6e6e6)',
                  borderRadius: 14,
                  display: 'grid',
                  gap: 10,
                  padding: 16,
                }}
              >
                <input name="providerId" type="hidden" value={preset.id} />
                <strong>{preset.label}</strong>
                <small style={{ opacity: 0.6 }}>
                  {preset.authType} · {current?.keyVaults ? 'Credential saved' : 'Not connected'}
                </small>
                <input
                  defaultValue={current?.label || preset.label}
                  name="label"
                  placeholder="Display name"
                  style={input}
                />
                <input
                  defaultValue={current?.defaultModel || preset.model}
                  name="defaultModel"
                  placeholder="Default model"
                  style={input}
                />
                {preset.id === 'vertexai' && (
                  <input name="region" placeholder="Region, e.g. us-central1" style={input} />
                )}
                {preset.id === 'openai' && (
                  <input name="baseURL" placeholder="Optional base URL" style={input} />
                )}
                <textarea
                  name="credential"
                  placeholder={
                    current?.keyVaults ? 'Leave blank to keep saved credential' : preset.placeholder
                  }
                  style={{ ...input, minHeight: 92, resize: 'vertical' }}
                />
                <label>
                  <input defaultChecked={current?.enabled ?? true} name="enabled" type="checkbox" />{' '}
                  Active
                </label>
                <label>
                  <input
                    defaultChecked={current?.isDefault ?? false}
                    name="isDefault"
                    type="checkbox"
                  />{' '}
                  Default provider
                </label>
                <button style={{ ...input, cursor: 'pointer', fontWeight: 700 }} type="submit">
                  Save provider
                </button>
              </form>
            );
          })}
        </div>

        <div
          style={{
            background: 'rgba(127,127,127,.08)',
            borderRadius: 12,
            marginTop: 14,
            padding: 14,
          }}
        >
          <strong>ChatGPT plan connection</strong>
          <p style={{ marginBottom: 0, opacity: 0.72 }}>
            Shared use of one personal ChatGPT subscription is not enabled. A hosted commercial
            Sign in with ChatGPT integration needs an approved OAuth client before it can be
            implemented safely. Vertex AI and OpenAI API credentials are production-ready options.
          </p>
        </div>
      </section>

      <section style={{ ...card, marginBottom: 22 }}>
        <h2 style={{ marginTop: 0 }}>Plan & Limits</h2>
        <div
          style={{
            display: 'grid',
            gap: 14,
            gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))',
          }}
        >
          {plans.map((plan) => (
            <form
              action={savePlan}
              key={plan.id}
              style={{
                border: '1px solid var(--lobe-color-border-secondary, #e6e6e6)',
                borderRadius: 14,
                display: 'grid',
                gap: 9,
                padding: 16,
              }}
            >
              <input name="id" type="hidden" value={plan.id} />
              <label>
                Name
                <input defaultValue={plan.name} name="name" style={input} />
              </label>
              <label>
                Price (₹ / month)
                <input defaultValue={plan.priceInr} min="0" name="priceInr" style={input} type="number" />
              </label>
              <label>
                Messages / month
                <input
                  defaultValue={plan.messagesPerMonth}
                  min="0"
                  name="messagesPerMonth"
                  style={input}
                  type="number"
                />
              </label>
              <label>
                Agents
                <input
                  defaultValue={plan.agentsCount}
                  min="0"
                  name="agentsCount"
                  style={input}
                  type="number"
                />
              </label>
              <label>
                <input defaultChecked={plan.enabled} name="enabled" type="checkbox" /> Enabled
              </label>
              <button style={{ ...input, cursor: 'pointer', fontWeight: 700 }} type="submit">
                Update {plan.name}
              </button>
            </form>
          ))}
        </div>
      </section>

      <section style={card}>
        <h2 style={{ marginTop: 0 }}>Customer Management</h2>
        <p style={{ opacity: 0.65 }}>
          Latest 100 accounts. Change plan/status, suspend access, or extend a trial manually.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', minWidth: 980, width: '100%' }}>
            <thead>
              <tr>
                {[
                  'Customer',
                  'Plan',
                  'Status',
                  'Trial ends',
                  'Messages this month',
                  'AI cost',
                  'Actions',
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      borderBottom: '1px solid var(--lobe-color-border, #ddd)',
                      padding: '10px 8px',
                      textAlign: 'left',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => {
                const currentUsage = usage.get(customer.userId);
                return (
                  <tr key={customer.userId}>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      <strong>{customer.fullName || '—'}</strong>
                      <br />
                      <small>{customer.email || customer.userId}</small>
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      {customer.planId || 'unassigned'}
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      {customer.status || '—'}
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      {customer.trialEndsAt?.toISOString().slice(0, 10) || '—'}
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      {currentUsage?.messageCount || 0}
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      ${Number(currentUsage?.aiCostUsd || 0).toFixed(4)}
                    </td>
                    <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                      <form
                        action={updateCustomer}
                        style={{ alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: 6 }}
                      >
                        <input name="userId" type="hidden" value={customer.userId} />
                        <select
                          defaultValue={customer.planId || plans[0]?.id}
                          name="planId"
                          style={{ ...input, width: 125 }}
                        >
                          {plans.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                              {plan.name}
                            </option>
                          ))}
                        </select>
                        <select
                          defaultValue={customer.status || 'trial'}
                          name="status"
                          style={{ ...input, width: 120 }}
                        >
                          <option value="trial">trial</option>
                          <option value="paid">paid</option>
                          <option value="suspended">suspended</option>
                        </select>
                        <input
                          min="0"
                          name="extendDays"
                          placeholder="+ trial days"
                          style={{ ...input, width: 120 }}
                          type="number"
                        />
                        <button style={{ ...input, cursor: 'pointer', width: 'auto' }} type="submit">
                          Apply
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <footer style={{ marginTop: 18, opacity: 0.55 }}>BotsTeam · hello@botsteam.in</footer>
    </main>
  );
}
