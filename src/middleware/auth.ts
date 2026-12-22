import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: typeof adminUsers.$inferSelect;
}

const DEFAULT_BOOTSTRAP_ADMINS = ['rd630264@gmail.com'];

function getSingleOwnerEmail(): string {
  return (process.env['ADMIN_OWNER_EMAIL'] ?? '').trim().toLowerCase();
}

function getAllowedBootstrapEmails(): Set<string> {
  const fromEnv = (process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_BOOTSTRAP_ADMINS, ...fromEnv]);
}

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
    return;
  }

  const email = (decoded.email ?? '').trim().toLowerCase();
  if (!email) {
    res.status(403).json({ error: 'Account email is required for administrator access.' });
    return;
  }

  // Block unverified email accounts so nobody can claim an admin address without verification
  if (decoded.email_verified !== true) {
    res.status(403).json({ error: 'Verified email address required for administrator access.' });
    return;
  }

  // Strict single-owner mode: when ADMIN_OWNER_EMAIL is set on the server,
  // reject every other Google account/email unconditionally.
  const ownerEmail = getSingleOwnerEmail();
  if (ownerEmail && email !== ownerEmail) {
    res.status(403).json({ error: 'Access denied. This admin portal is locked to the owner account only.' });
    return;
  }

  try {
    const existingByUid = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.uid, decoded.uid))
      .limit(1);

    if (
      existingByUid[0] &&
      existingByUid[0].role === 'admin' &&
      existingByUid[0].email.toLowerCase() === email
    ) {
      await db
        .update(adminUsers)
        .set({ lastLoginAt: new Date() })
        .where(eq(adminUsers.id, existingByUid[0].id));
      req.user = decoded;
      req.adminRecord = existingByUid[0];
      next();
      return;
    }

    const existingByEmail = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    if (existingByEmail[0] && existingByEmail[0].role === 'admin') {
      const updated = await db
        .update(adminUsers)
        .set({
          uid: decoded.uid,
          displayName: decoded.name || existingByEmail[0].displayName,
          lastLoginAt: new Date(),
        })
        .where(eq(adminUsers.id, existingByEmail[0].id))
        .returning();
      req.user = decoded;
      req.adminRecord = updated[0];
      next();
      return;
    }

    // If ADMIN_OWNER_EMAIL explicitly matches this verified email, allow provisioning it
    if (ownerEmail && email === ownerEmail) {
      const inserted = await db
        .insert(adminUsers)
        .values({
          uid: decoded.uid,
          email,
          role: 'admin',
          displayName: decoded.name || 'Owner',
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: {
            uid: decoded.uid,
            role: 'admin',
            displayName: decoded.name || 'Owner',
            lastLoginAt: new Date(),
          },
        })
        .returning();
      req.user = decoded;
      req.adminRecord = inserted[0];
      next();
      return;
    }

    // Bootstrap only when the admin_users table is completely empty so revoked accounts
    // are never silently re-granted access.
    const [{ count: adminCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminUsers);

    if ((adminCount ?? 0) === 0 && getAllowedBootstrapEmails().has(email)) {
      const inserted = await db
        .insert(adminUsers)
        .values({
          uid: decoded.uid,
          email,
          role: 'admin',
          displayName: decoded.name || 'Administrator',
          lastLoginAt: new Date(),
        })
        .returning();
      req.user = decoded;
      req.adminRecord = inserted[0];
      next();
      return;
    }

    res.status(403).json({ error: 'Access denied. Only the authorized owner account can sign in.' });
    return;
  } catch (error) {
    console.error('Administrator authorization lookup failed:', error);
    res.status(500).json({ error: 'Authorization check failed. Please try again later.' });
    return;
  }
};
