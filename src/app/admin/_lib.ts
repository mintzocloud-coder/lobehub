import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { getServerDB } from '@/database/core/db-adaptor';
import { users } from '@/database/schemas';

export const requireBotsTeamAdmin = async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect('/');

  const db = await getServerDB();
  const [user] = await db
    .select({ email: users.email, id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  const allowlist = (process.env.BOTSTEAM_ADMIN_EMAILS || 'hello@botsteam.in')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    user?.role === 'admin' ||
    (!!user?.email && allowlist.includes(user.email.toLowerCase()));

  if (!isAdmin) redirect('/');

  return { db, user };
};
