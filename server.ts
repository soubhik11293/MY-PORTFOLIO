import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import express, { type Request, type Response, type NextFunction } from 'express';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { ensureSeeded } from './src/db/seedData.ts';
import {
  achievements,
  activityLog,
  adminActivityLogs,
  adminUsers,
  contactMessages,
  education,
  experiences,
  githubConfig,
  githubProjectLinks,
  navigationItems,
  profile,
  projects,
  research,
  skills,
  socialLinks,
  timeline,
  uploadedAssets,
  websiteSettings,
} from './src/db/schema.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';
import {
  computeGithubOverview,
  fetchGithubRepoDetail,
  getLastRateLimit,
  hasGithubOAuthConfig,
  hasGithubServerToken,
  syncGithubAccount,
} from './src/lib/githubService.ts';
import {
  GITHUB_SESSION_COOKIE_NAME,
  GITHUB_STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteGithubSession,
  getGithubRedirectUri,
  getGithubSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveGithubSession,
} from './src/lib/githubOAuth.ts';
import type { GithubProfileInfo, GithubRepoSummary } from './src/types/portfolio.ts';
import {
  achievementInputSchema,
  activityEntrySchema,
  contactSubmissionSchema,
  educationInputSchema,
  experienceInputSchema,
  githubConnectSchema,
  githubProjectLinkSchema,
  mediaCategorySchema,
  navigationItemInputSchema,
  profileUpdateSchema,
  projectInputSchema,
  researchInputSchema,
  settingsUpdateSchema,
  skillInputSchema,
  socialLinkInputSchema,
  timelineInputSchema,
} from './src/utils/validation.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

// Simple sliding-window in-memory rate limiter
function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
      }
    }
    next();
  };
}

const contactLimiter = createRateLimiter(6, 10 * 60 * 1000);
const adminActionLimiter = createRateLimiter(120, 60 * 1000);

function parseIdParam(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Validate magic bytes for allowed upload MIME types
function detectMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

// Optional GitHub public repo fetch (strictly allowlisted host: api.github.com)
async function fetchGithubRepos(username: string) {
  const cleanUser = (username || process.env['GITHUB_USERNAME'] || '').trim();
  const token = (process.env['GITHUB_TOKEN'] || '').trim();
  if (!cleanUser || !/^[a-zA-Z0-9-]+$/.test(cleanUser)) {
    return {
      connected: false,
      username: cleanUser,
      sourceLabel: 'Manually managed activity log',
      repos: [],
    };
  }
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SOUBHIK-OS-Portfolio',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?sort=updated&per_page=6`,
      { headers, signal: AbortSignal.timeout(4000) },
    );
    if (!response.ok) {
      return {
        connected: false,
        username: cleanUser,
        sourceLabel: 'Manually managed activity log (GitHub API unavailable)',
        repos: [],
      };
    }
    const raw = (await response.json()) as Array<{
      name?: string;
      description?: string | null;
      language?: string | null;
      stargazers_count?: number;
      html_url?: string;
      updated_at?: string;
    }>;
    return {
      connected: true,
      username: cleanUser,
      sourceLabel: 'Live GitHub API repositories + database activity log',
      repos: raw.slice(0, 6).map((r) => ({
        name: String(r.name ?? ''),
        description: String(r.description ?? ''),
        language: String(r.language ?? ''),
        stars: Number(r.stargazers_count ?? 0),
        url: typeof r.html_url === 'string' && r.html_url.startsWith('https://github.com/') ? r.html_url : '',
        updatedAt: String(r.updated_at ?? ''),
      })),
    };
  } catch {
    return {
      connected: false,
      username: cleanUser,
      sourceLabel: 'Manually managed activity log',
      repos: [],
    };
  }
}

const DEFAULT_NAV_ITEMS = [
  { label: 'About', sectionId: 'sec-about', sortOrder: 0, isEnabled: true },
  { label: 'Skills', sectionId: 'sec-skills', sortOrder: 1, isEnabled: true },
  { label: 'Projects', sectionId: 'sec-projects', sortOrder: 2, isEnabled: true },
  { label: 'Research', sectionId: 'sec-research', sortOrder: 3, isEnabled: true },
  { label: 'Journey', sectionId: 'sec-journey', sortOrder: 4, isEnabled: true },
  { label: 'Activity', sectionId: 'sec-activity', sortOrder: 5, isEnabled: true },
  { label: 'Contact', sectionId: 'sec-contact', sortOrder: 6, isEnabled: true },
];

let extendedSchemaPromise: Promise<void> | null = null;

async function ensureExtendedSchema(): Promise<void> {
  if (!extendedSchemaPromise) {
    extendedSchemaPromise = (async () => {
      const [existingNavCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(navigationItems);
      if ((existingNavCount?.count ?? 0) === 0) {
        await db.insert(navigationItems).values(DEFAULT_NAV_ITEMS);
      }
    })().catch((err) => {
      extendedSchemaPromise = null;
      throw err;
    });
  }
  await extendedSchemaPromise;
}

async function logAdminAction(
  req: AuthRequest,
  action: string,
  moduleName: string,
  summary: string,
): Promise<void> {
  try {
    await ensureExtendedSchema();
    const actorEmail = (req.adminRecord?.email ?? req.user?.email ?? 'admin').slice(0, 160);
    await db.insert(adminActivityLogs).values({
      actorEmail,
      action: action.slice(0, 40),
      module: moduleName.slice(0, 60),
      summary: summary.slice(0, 280),
    });
  } catch (err) {
    console.error('Failed to record admin activity log:', err);
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));
  app.use(cookieParser());

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // GitHub OAuth 2.0 iframe-safe popup routes (server-side secret exchange only)
  const GITHUB_OAUTH_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
  const GITHUB_OAUTH_TOKEN_URL = 'https://github.com/login/oauth/access_token';
  const OAUTH_COOKIE_BASE = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
  };
  const OAUTH_STATE_COOKIE_BASE = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/auth/callback',
  };

  app.get('/api/auth/github/url', requireAdmin, (_req, res) => {
    const clientId = (process.env['GITHUB_CLIENT_ID'] || '').trim();
    if (!clientId) {
      res.status(400).json({
        error: 'GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET are not configured in Settings > Secrets.',
      });
      return;
    }
    const { state, nonce } = createOAuthState();
    res.cookie(GITHUB_STATE_COOKIE_NAME, nonce, {
      ...OAUTH_STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getGithubRedirectUri('/auth/callback'),
      response_type: 'code',
      scope: 'read:user repo',
      state,
    });
    res.json({ url: `${GITHUB_OAUTH_AUTHORIZE_URL}?${params.toString()}` });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[GITHUB_STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(GITHUB_STATE_COOKIE_NAME, OAUTH_STATE_COOKIE_BASE);

    if (error || !code || !consumeOAuthState(state, stateNonce)) {
      res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state.'));
      return;
    }

    try {
      const tokenResp = await fetch(GITHUB_OAUTH_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: (process.env['GITHUB_CLIENT_ID'] || '').trim(),
          client_secret: (process.env['GITHUB_CLIENT_SECRET'] || '').trim(),
          code,
          redirect_uri: getGithubRedirectUri('/auth/callback'),
        }),
        signal: AbortSignal.timeout(8000),
      });
      const tokenData = (await tokenResp.json()) as { access_token?: string; error?: string; error_description?: string };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
      }

      // Fetch authenticated GitHub login strictly on the server
      let login = '';
      try {
        const meResp = await fetch('https://api.github.com/user', {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${tokenData.access_token}`,
            'User-Agent': 'SOUBHIK-OS-Portfolio-Admin',
          },
          signal: AbortSignal.timeout(8000),
        });
        if (meResp.ok) {
          const meJson = (await meResp.json()) as { login?: string };
          login = String(meJson.login ?? '');
        }
      } catch {
        // Non-fatal; login will resolve on next sync
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      saveGithubSession(sessionId, tokenData.access_token, login);
      res.cookie(GITHUB_SESSION_COOKIE_NAME, sessionId, {
        ...OAUTH_COOKIE_BASE,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      // Persist connected GitHub account & initial synced repos automatically
      if (login) {
        try {
          const existingCfg = await db.select().from(githubConfig).orderBy(asc(githubConfig.id)).limit(1);
          const syncResult = await syncGithubAccount(login, tokenData.access_token);
          if (syncResult.ok) {
            if (existingCfg[0]) {
              await db
                .update(githubConfig)
                .set({
                  connected: true,
                  username: login,
                  lastSyncedAt: new Date(),
                  lastSyncStatus: 'ok',
                  lastSyncError: '',
                  cachedReposJson: syncResult.repos as unknown as Array<Record<string, unknown>>,
                  cachedProfileJson: syncResult.profile as unknown as Record<string, unknown>,
                  updatedAt: new Date(),
                })
                .where(eq(githubConfig.id, existingCfg[0].id));
            } else {
              await db.insert(githubConfig).values({
                connected: true,
                username: login,
                autoSyncMinutes: 15,
                lastSyncedAt: new Date(),
                lastSyncStatus: 'ok',
                lastSyncError: '',
                cachedReposJson: syncResult.repos as unknown as Array<Record<string, unknown>>,
                cachedProfileJson: syncResult.profile as unknown as Record<string, unknown>,
              });
            }
          }
        } catch (syncErr) {
          console.error('Initial OAuth GitHub sync failed:', syncErr);
        }
      }

      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('GitHub OAuth callback error:', err);
      // Avoid 502/503/504: AI Studio Nginx intercepts them with warmup.html
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'GitHub token exchange failed.'));
    }
  });

  app.get('/api/auth/github/status', requireAdmin, (req, res) => {
    const sid = req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined;
    const session = getGithubSession(sid);
    res.json({
      connected: Boolean(session),
      login: session?.login || '',
      oauthConfigured: hasGithubOAuthConfig(),
    });
  });

  app.post('/api/auth/github/logout', requireAdmin, (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }
    const sid = req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined;
    deleteGithubSession(sid);
    res.clearCookie(GITHUB_SESSION_COOKIE_NAME, OAUTH_COOKIE_BASE);
    res.json({ ok: true });
  });

  // Safe DB-backed asset endpoint
  app.get('/api/assets/:id', async (req, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
      res.status(400).json({ error: 'Invalid asset ID.' });
      return;
    }
    try {
      const [asset] = await db
        .select()
        .from(uploadedAssets)
        .where(eq(uploadedAssets.id, id))
        .limit(1);
      if (!asset) {
        res.status(404).json({ error: 'Asset not found.' });
        return;
      }
      const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
      const mime = allowed.has(asset.mimeType) ? asset.mimeType : 'application/octet-stream';
      const buf = Buffer.from(asset.dataBase64, 'base64');
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch (error) {
      console.error('Failed to serve asset:', error);
      res.status(500).json({ error: 'Failed to retrieve asset.' });
    }
  });

  // Public read-only portfolio payload (ONLY published content, zero private data)
  app.get('/api/public/portfolio', async (_req, res) => {
    try {
      await ensureSeeded();
      await ensureExtendedSchema();

      const [
        profileRows,
        socialRows,
        skillRows,
        projectRows,
        researchRows,
        eduRows,
        timelineRows,
        achRows,
        expRows,
        publicGithubLinks,
        activityRows,
        navRows,
        settingsRows,
      ] = await Promise.all([
        db.select().from(profile).orderBy(asc(profile.id)).limit(1),
        db
          .select()
          .from(socialLinks)
          .where(eq(socialLinks.isPublished, true))
          .orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id)),
        db
          .select()
          .from(skills)
          .where(eq(skills.isPublished, true))
          .orderBy(asc(skills.sortOrder), asc(skills.id)),
        db
          .select()
          .from(projects)
          .where(eq(projects.isPublished, true))
          .orderBy(asc(projects.sortOrder), desc(projects.updatedAt)),
        db
          .select()
          .from(research)
          .where(eq(research.isPublished, true))
          .orderBy(desc(research.updatedAt)),
        db
          .select()
          .from(education)
          .where(eq(education.isPublished, true))
          .orderBy(asc(education.sortOrder), asc(education.id)),
        db
          .select()
          .from(timeline)
          .where(eq(timeline.isPublished, true))
          .orderBy(asc(timeline.sortOrder), asc(timeline.id)),
        db
          .select()
          .from(achievements)
          .where(eq(achievements.isPublished, true))
          .orderBy(asc(achievements.sortOrder), asc(achievements.id)),
        db
          .select()
          .from(experiences)
          .where(eq(experiences.isPublished, true))
          .orderBy(desc(experiences.isCurrent), asc(experiences.sortOrder), desc(experiences.startDate)),
        db
          .select()
          .from(githubProjectLinks)
          .where(eq(githubProjectLinks.isPublic, true))
          .orderBy(desc(githubProjectLinks.linkedAt)),
        db.select().from(activityLog).orderBy(asc(activityLog.activityDate)),
        db
          .select()
          .from(navigationItems)
          .where(eq(navigationItems.isEnabled, true))
          .orderBy(asc(navigationItems.sortOrder), asc(navigationItems.id)),
        db.select().from(websiteSettings).orderBy(asc(websiteSettings.id)).limit(1),
      ]);

      const currentProfile = profileRows[0] ?? null;
      const currentSettings = settingsRows[0];
      const githubLive = await fetchGithubRepos(currentProfile?.githubUsername ?? '');

      res.json({
        profile: currentProfile,
        socialLinks: socialRows,
        skills: skillRows,
        projects: projectRows,
        research: researchRows,
        education: eduRows,
        timeline: timelineRows,
        achievements: achRows,
        experiences: expRows,
        githubProjectLinks: publicGithubLinks,
        activityLog: activityRows,
        navigationItems: navRows,
        settings: currentSettings,
        githubLive,
        stats: {
          totalProjects: projectRows.length,
          totalResearch: researchRows.length,
          totalSkills: skillRows.length,
          totalCertifications: achRows.length,
          lastUpdated: currentProfile?.updatedAt ?? currentSettings?.updatedAt ?? new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Public portfolio fetch failed:', error);
      res.status(500).json({ error: 'Unable to load portfolio data. Please try again later.' });
    }
  });

  // Public validated contact submission
  app.post('/api/contact', contactLimiter, async (req, res) => {
    const parsed = contactSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Please review the form fields.',
      });
      return;
    }

    try {
      await ensureSeeded();
      const [inserted] = await db
        .insert(contactMessages)
        .values({
          name: parsed.data.name,
          email: parsed.data.email,
          subject: parsed.data.subject,
          message: parsed.data.message,
          status: 'unread',
        })
        .returning({ id: contactMessages.id, createdAt: contactMessages.createdAt });

      res.status(201).json({
        ok: true,
        id: inserted.id,
        message: 'Message received and stored securely.',
      });
    } catch (error) {
      console.error('Contact submission failed:', error);
      res.status(500).json({ error: 'Unable to save your message right now. Please try again.' });
    }
  });

  // Protected Administrator API Routes
  const adminRouter = express.Router();
  adminRouter.use(adminActionLimiter);
  adminRouter.use(requireAdmin);

  adminRouter.get('/session', (req: AuthRequest, res) => {
    res.json({
      authorized: true,
      email: req.adminRecord?.email ?? req.user?.email ?? '',
      displayName: req.adminRecord?.displayName ?? req.user?.name ?? 'Administrator',
      role: req.adminRecord?.role ?? 'admin',
    });
  });

  adminRouter.get('/overview', async (_req, res) => {
    try {
      await ensureSeeded();
      await ensureExtendedSchema();
      const [
        [projCount],
        [skillCount],
        [resCount],
        [achCount],
        [msgCount],
        [unreadCount],
        [mediaCount],
        [navCount],
        profileRows,
        socialRows,
        skillRows,
        projectRows,
        researchRows,
        eduRows,
        timelineRows,
        achRows,
        expRows,
        messageRows,
        activityRows,
        recentAuditRows,
        settingsRows,
      ] = await Promise.all([
        db.select({ count: sql<number>`count(*)::int` }).from(projects),
        db.select({ count: sql<number>`count(*)::int` }).from(skills),
        db.select({ count: sql<number>`count(*)::int` }).from(research),
        db.select({ count: sql<number>`count(*)::int` }).from(achievements),
        db.select({ count: sql<number>`count(*)::int` }).from(contactMessages),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(contactMessages)
          .where(eq(contactMessages.status, 'unread')),
        db.select({ count: sql<number>`count(*)::int` }).from(uploadedAssets),
        db.select({ count: sql<number>`count(*)::int` }).from(navigationItems),
        db.select().from(profile).orderBy(asc(profile.id)).limit(1),
        db.select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id)),
        db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
        db.select().from(projects).orderBy(asc(projects.sortOrder), desc(projects.updatedAt)),
        db.select().from(research).orderBy(desc(research.updatedAt)),
        db.select().from(education).orderBy(asc(education.sortOrder), asc(education.id)),
        db.select().from(timeline).orderBy(asc(timeline.sortOrder), asc(timeline.id)),
        db.select().from(achievements).orderBy(asc(achievements.sortOrder), asc(achievements.id)),
        db.select().from(experiences).orderBy(desc(experiences.isCurrent), asc(experiences.sortOrder), desc(experiences.startDate)),
        db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)),
        db.select().from(activityLog).orderBy(desc(activityLog.activityDate)).limit(120),
        db.select().from(adminActivityLogs).orderBy(desc(adminActivityLogs.createdAt)).limit(12),
        db.select().from(websiteSettings).orderBy(asc(websiteSettings.id)).limit(1),
      ]);

      res.json({
        counts: {
          projects: projCount?.count ?? 0,
          skills: skillCount?.count ?? 0,
          research: resCount?.count ?? 0,
          achievements: achCount?.count ?? 0,
          experiences: expRows.length,
          messages: msgCount?.count ?? 0,
          unreadMessages: unreadCount?.count ?? 0,
          mediaAssets: mediaCount?.count ?? 0,
          navigationItems: navCount?.count ?? 0,
        },
        profile: profileRows[0] ?? null,
        socialLinks: socialRows,
        skills: skillRows,
        projects: projectRows,
        research: researchRows,
        education: eduRows,
        timeline: timelineRows,
        achievements: achRows,
        experiences: expRows,
        messages: messageRows,
        activityLog: activityRows,
        recentActivity: recentAuditRows,
        settings: settingsRows[0] ?? null,
      });
    } catch (error) {
      console.error('Admin overview failed:', error);
      res.status(500).json({ error: 'Failed to load administrator data.' });
    }
  });

  // Upload image or PDF safely into PostgreSQL
  adminRouter.post('/upload', async (req: AuthRequest, res) => {
    const filename = typeof req.body?.filename === 'string' ? path.basename(req.body.filename).slice(0, 120) : 'upload';
    const categoryParsed = mediaCategorySchema.safeParse(req.body?.category ?? 'general');
    const category = categoryParsed.success ? categoryParsed.data : 'general';
    const dataBase64Raw = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    const cleaned = dataBase64Raw.includes(',') ? dataBase64Raw.split(',')[1] : dataBase64Raw;
    if (!cleaned) {
      res.status(400).json({ error: 'Missing file content.' });
      return;
    }
    const buf = Buffer.from(cleaned, 'base64');
    if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'File must be between 1 byte and 4 MB.' });
      return;
    }
    const detectedMime = detectMimeFromMagicBytes(buf);
    if (!detectedMime) {
      res.status(400).json({ error: 'Only PNG, JPEG, WebP images and PDF documents are accepted.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const id = crypto.randomUUID();
      const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      await db.insert(uploadedAssets).values({
        id,
        filename: safeName,
        mimeType: detectedMime,
        sizeBytes: buf.length,
        dataBase64: buf.toString('base64'),
        category,
      });
      await logAdminAction(req, 'upload', 'media', `Uploaded asset "${safeName}" (${category}).`);
      res.status(201).json({
        id,
        url: `/api/assets/${id}`,
        mimeType: detectedMime,
        sizeBytes: buf.length,
        category,
        filename: safeName,
      });
    } catch (error) {
      console.error('Asset upload failed:', error);
      res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  });

  // Media Library management
  adminRouter.get('/media', async (_req, res) => {
    try {
      await ensureExtendedSchema();
      const rows = await db
        .select({
          id: uploadedAssets.id,
          filename: uploadedAssets.filename,
          mimeType: uploadedAssets.mimeType,
          sizeBytes: uploadedAssets.sizeBytes,
          category: uploadedAssets.category,
          createdAt: uploadedAssets.createdAt,
        })
        .from(uploadedAssets)
        .orderBy(desc(uploadedAssets.createdAt));
      res.json(rows.map((r) => ({ ...r, url: `/api/assets/${r.id}` })));
    } catch (error) {
      console.error('Media list failed:', error);
      res.status(500).json({ error: 'Failed to load media library.' });
    }
  });

  adminRouter.patch('/media/:id', async (req: AuthRequest, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
      res.status(400).json({ error: 'Invalid asset ID.' });
      return;
    }
    const categoryParsed = mediaCategorySchema.safeParse(req.body?.category);
    if (!categoryParsed.success) {
      res.status(400).json({ error: 'Invalid media category.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const [row] = await db
        .update(uploadedAssets)
        .set({ category: categoryParsed.data })
        .where(eq(uploadedAssets.id, id))
        .returning({
          id: uploadedAssets.id,
          filename: uploadedAssets.filename,
          mimeType: uploadedAssets.mimeType,
          sizeBytes: uploadedAssets.sizeBytes,
          category: uploadedAssets.category,
          createdAt: uploadedAssets.createdAt,
        });
      if (!row) {
        res.status(404).json({ error: 'Asset not found.' });
        return;
      }
      await logAdminAction(req, 'update', 'media', `Moved "${row.filename}" to ${categoryParsed.data}.`);
      res.json({ ...row, url: `/api/assets/${row.id}` });
    } catch (error) {
      console.error('Media update failed:', error);
      res.status(500).json({ error: 'Failed to update media asset.' });
    }
  });

  adminRouter.delete('/media/:id', async (req: AuthRequest, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
      res.status(400).json({ error: 'Invalid asset ID.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const [deleted] = await db
        .delete(uploadedAssets)
        .where(eq(uploadedAssets.id, id))
        .returning({ filename: uploadedAssets.filename });
      if (!deleted) {
        res.status(404).json({ error: 'Asset not found.' });
        return;
      }
      await logAdminAction(req, 'delete', 'media', `Deleted asset "${deleted.filename}".`);
      res.json({ ok: true });
    } catch (error) {
      console.error('Media delete failed:', error);
      res.status(500).json({ error: 'Failed to delete asset.' });
    }
  });

  // Navigation items CRUD
  adminRouter.get('/navigation', async (_req, res) => {
    try {
      await ensureExtendedSchema();
      const rows = await db
        .select()
        .from(navigationItems)
        .orderBy(asc(navigationItems.sortOrder), asc(navigationItems.id));
      res.json(rows);
    } catch (error) {
      console.error('Navigation list failed:', error);
      res.status(500).json({ error: 'Failed to load navigation items.' });
    }
  });

  adminRouter.post('/navigation', async (req: AuthRequest, res) => {
    const parsed = navigationItemInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid navigation item.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const [row] = await db.insert(navigationItems).values(parsed.data).returning();
      await logAdminAction(req, 'create', 'navigation', `Added nav item "${row.label}" -> ${row.sectionId}.`);
      res.status(201).json(row);
    } catch (error) {
      console.error('Navigation create failed:', error);
      res.status(500).json({ error: 'Failed to create navigation item.' });
    }
  });

  adminRouter.put('/navigation/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = navigationItemInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid navigation item.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const [row] = await db
        .update(navigationItems)
        .set(parsed.data)
        .where(eq(navigationItems.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      await logAdminAction(req, 'update', 'navigation', `Updated nav item "${row.label}".`);
      res.json(row);
    } catch (error) {
      console.error('Navigation update failed:', error);
      res.status(500).json({ error: 'Failed to update navigation item.' });
    }
  });

  adminRouter.delete('/navigation/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await ensureExtendedSchema();
      const [deleted] = await db
        .delete(navigationItems)
        .where(eq(navigationItems.id, id))
        .returning({ label: navigationItems.label });
      if (deleted) {
        await logAdminAction(req, 'delete', 'navigation', `Removed nav item "${deleted.label}".`);
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Navigation delete failed:', error);
      res.status(500).json({ error: 'Failed to delete navigation item.' });
    }
  });

  // Audit logs & authorized admins read-only endpoints
  adminRouter.get('/audit-logs', async (_req, res) => {
    try {
      await ensureExtendedSchema();
      const rows = await db
        .select()
        .from(adminActivityLogs)
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(100);
      res.json(rows);
    } catch (error) {
      console.error('Audit logs fetch failed:', error);
      res.status(500).json({ error: 'Failed to load activity log.' });
    }
  });

  adminRouter.get('/admins', async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: adminUsers.id,
          email: adminUsers.email,
          displayName: adminUsers.displayName,
          role: adminUsers.role,
          lastLoginAt: adminUsers.lastLoginAt,
          createdAt: adminUsers.createdAt,
        })
        .from(adminUsers)
        .orderBy(asc(adminUsers.id));
      res.json(rows);
    } catch (error) {
      console.error('Admins fetch failed:', error);
      res.status(500).json({ error: 'Failed to load authorized administrators.' });
    }
  });

  adminRouter.delete('/admins/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid administrator ID.' });
      return;
    }
    try {
      const [target] = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.id, id))
        .limit(1);
      if (!target) {
        res.status(404).json({ error: 'Administrator record not found.' });
        return;
      }
      const actorEmail = (req.adminRecord?.email ?? req.user?.email ?? '').toLowerCase();
      if (target.email.toLowerCase() === actorEmail) {
        res.status(400).json({ error: 'You cannot remove your own active administrator account.' });
        return;
      }
      await db.delete(adminUsers).where(eq(adminUsers.id, id));
      await logAdminAction(
        req,
        'delete',
        'security',
        `Revoked administrator access for ${target.email}.`,
      );
      res.json({ ok: true });
    } catch (error) {
      console.error('Admin revoke failed:', error);
      res.status(500).json({ error: 'Failed to revoke administrator access.' });
    }
  });

  // Profile
  adminRouter.put('/profile', async (req: AuthRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data.' });
      return;
    }
    try {
      const existing = await db.select().from(profile).orderBy(asc(profile.id)).limit(1);
      if (existing[0]) {
        const [updated] = await db
          .update(profile)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(profile.id, existing[0].id))
          .returning();
        await logAdminAction(req, 'update', 'profile', `Updated profile "${updated.fullName}".`);
        res.json(updated);
      } else {
        const [created] = await db.insert(profile).values(parsed.data).returning();
        await logAdminAction(req, 'create', 'profile', `Created profile "${created.fullName}".`);
        res.json(created);
      }
    } catch (error) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: 'Failed to save profile.' });
    }
  });

  // Settings (theme, animations, boot, SEO, typography)
  adminRouter.put('/settings', async (req: AuthRequest, res) => {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings.' });
      return;
    }
    try {
      await ensureExtendedSchema();
      const existing = await db.select().from(websiteSettings).orderBy(asc(websiteSettings.id)).limit(1);
      if (existing[0]) {
        const [updated] = await db
          .update(websiteSettings)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(websiteSettings.id, existing[0].id))
          .returning();
        await logAdminAction(req, 'update', 'settings', `Published settings for "${updated.siteTitle}".`);
        res.json(updated);
      } else {
        const [created] = await db.insert(websiteSettings).values(parsed.data).returning();
        await logAdminAction(req, 'create', 'settings', `Created settings for "${created.siteTitle}".`);
        res.json(created);
      }
    } catch (error) {
      console.error('Settings update failed:', error);
      res.status(500).json({ error: 'Failed to save appearance settings.' });
    }
  });

  // Social links CRUD
  adminRouter.post('/social-links', async (req, res) => {
    const parsed = socialLinkInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid social link.' });
      return;
    }
    try {
      const [row] = await db.insert(socialLinks).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Social link create failed:', error);
      res.status(500).json({ error: 'Failed to create social link.' });
    }
  });
  adminRouter.put('/social-links/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = socialLinkInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid social link.' });
      return;
    }
    try {
      const [row] = await db.update(socialLinks).set(parsed.data).where(eq(socialLinks.id, id)).returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Social link update failed:', error);
      res.status(500).json({ error: 'Failed to update social link.' });
    }
  });
  adminRouter.delete('/social-links/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(socialLinks).where(eq(socialLinks.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Social link delete failed:', error);
      res.status(500).json({ error: 'Failed to delete social link.' });
    }
  });

  // Skills CRUD
  adminRouter.post('/skills', async (req, res) => {
    const parsed = skillInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid skill.' });
      return;
    }
    try {
      const [row] = await db.insert(skills).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Skill create failed:', error);
      res.status(500).json({ error: 'Failed to create skill.' });
    }
  });
  adminRouter.put('/skills/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = skillInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid skill.' });
      return;
    }
    try {
      const [row] = await db.update(skills).set(parsed.data).where(eq(skills.id, id)).returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Skill update failed:', error);
      res.status(500).json({ error: 'Failed to update skill.' });
    }
  });
  adminRouter.delete('/skills/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(skills).where(eq(skills.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Skill delete failed:', error);
      res.status(500).json({ error: 'Failed to delete skill.' });
    }
  });

  // Projects CRUD
  adminRouter.post('/projects', async (req, res) => {
    const parsed = projectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project.' });
      return;
    }
    try {
      const [row] = await db.insert(projects).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Project create failed:', error);
      res.status(500).json({ error: 'Failed to create project. Ensure the Project ID is unique.' });
    }
  });
  adminRouter.put('/projects/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = projectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project.' });
      return;
    }
    try {
      const [row] = await db
        .update(projects)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(projects.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Project update failed:', error);
      res.status(500).json({ error: 'Failed to update project.' });
    }
  });
  adminRouter.delete('/projects/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(projects).where(eq(projects.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Project delete failed:', error);
      res.status(500).json({ error: 'Failed to delete project.' });
    }
  });

  // Research CRUD
  adminRouter.post('/research', async (req, res) => {
    const parsed = researchInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid research entry.' });
      return;
    }
    try {
      const [row] = await db.insert(research).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Research create failed:', error);
      res.status(500).json({ error: 'Failed to create research entry.' });
    }
  });
  adminRouter.put('/research/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = researchInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid research entry.' });
      return;
    }
    try {
      const [row] = await db
        .update(research)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(research.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Research update failed:', error);
      res.status(500).json({ error: 'Failed to update research entry.' });
    }
  });
  adminRouter.delete('/research/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(research).where(eq(research.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Research delete failed:', error);
      res.status(500).json({ error: 'Failed to delete research entry.' });
    }
  });

  // Education CRUD
  adminRouter.post('/education', async (req, res) => {
    const parsed = educationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid education entry.' });
      return;
    }
    try {
      const [row] = await db.insert(education).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Education create failed:', error);
      res.status(500).json({ error: 'Failed to create education entry.' });
    }
  });
  adminRouter.put('/education/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = educationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid education entry.' });
      return;
    }
    try {
      const [row] = await db.update(education).set(parsed.data).where(eq(education.id, id)).returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Education update failed:', error);
      res.status(500).json({ error: 'Failed to update education entry.' });
    }
  });
  adminRouter.delete('/education/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(education).where(eq(education.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Education delete failed:', error);
      res.status(500).json({ error: 'Failed to delete education entry.' });
    }
  });

  // Timeline CRUD
  adminRouter.post('/timeline', async (req, res) => {
    const parsed = timelineInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid timeline entry.' });
      return;
    }
    try {
      const [row] = await db.insert(timeline).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Timeline create failed:', error);
      res.status(500).json({ error: 'Failed to create timeline entry.' });
    }
  });
  adminRouter.put('/timeline/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = timelineInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid timeline entry.' });
      return;
    }
    try {
      const [row] = await db.update(timeline).set(parsed.data).where(eq(timeline.id, id)).returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Timeline update failed:', error);
      res.status(500).json({ error: 'Failed to update timeline entry.' });
    }
  });
  adminRouter.delete('/timeline/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(timeline).where(eq(timeline.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Timeline delete failed:', error);
      res.status(500).json({ error: 'Failed to delete timeline entry.' });
    }
  });

  // Achievements CRUD
  adminRouter.post('/achievements', async (req, res) => {
    const parsed = achievementInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid achievement entry.' });
      return;
    }
    try {
      const [row] = await db.insert(achievements).values(parsed.data).returning();
      res.status(201).json(row);
    } catch (error) {
      console.error('Achievement create failed:', error);
      res.status(500).json({ error: 'Failed to create achievement.' });
    }
  });
  adminRouter.put('/achievements/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = achievementInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid achievement entry.' });
      return;
    }
    try {
      const [row] = await db.update(achievements).set(parsed.data).where(eq(achievements.id, id)).returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Achievement update failed:', error);
      res.status(500).json({ error: 'Failed to update achievement.' });
    }
  });
  adminRouter.delete('/achievements/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(achievements).where(eq(achievements.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Achievement delete failed:', error);
      res.status(500).json({ error: 'Failed to delete achievement.' });
    }
  });

  // Contact Messages Inbox
  adminRouter.patch('/messages/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const status = req.body?.status;
    if (status !== 'read' && status !== 'unread' && status !== 'archived') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    try {
      const [row] = await db
        .update(contactMessages)
        .set({ status })
        .where(eq(contactMessages.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('Message update failed:', error);
      res.status(500).json({ error: 'Failed to update message status.' });
    }
  });
  adminRouter.delete('/messages/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(contactMessages).where(eq(contactMessages.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Message delete failed:', error);
      res.status(500).json({ error: 'Failed to delete message.' });
    }
  });

  // Activity Log (Contribution Heatmap) management
  adminRouter.post('/activity', async (req, res) => {
    const parsed = activityEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid activity entry.' });
      return;
    }
    try {
      const existing = await db
        .select()
        .from(activityLog)
        .where(eq(activityLog.activityDate, parsed.data.activityDate))
        .limit(1);
      if (existing[0]) {
        const [updated] = await db
          .update(activityLog)
          .set({
            count: parsed.data.count,
            source: parsed.data.source || 'manual',
            note: parsed.data.note,
          })
          .where(eq(activityLog.id, existing[0].id))
          .returning();
        res.json(updated);
      } else {
        const [created] = await db
          .insert(activityLog)
          .values({
            activityDate: parsed.data.activityDate,
            count: parsed.data.count,
            source: parsed.data.source || 'manual',
            note: parsed.data.note,
          })
          .returning();
        res.status(201).json(created);
      }
    } catch (error) {
      console.error('Activity log upsert failed:', error);
      res.status(500).json({ error: 'Failed to save activity entry.' });
    }
  });
  adminRouter.delete('/activity/:id', async (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      await db.delete(activityLog).where(eq(activityLog.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Activity log delete failed:', error);
      res.status(500).json({ error: 'Failed to delete activity entry.' });
    }
  });

  // Experiences CRUD (independent from Education/Timeline)
  adminRouter.get('/achievements', async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(achievements)
        .orderBy(asc(achievements.sortOrder), asc(achievements.id));
      res.json(rows);
    } catch (error) {
      console.error('Achievements fetch failed:', error);
      res.status(500).json({ error: 'Failed to load achievements.' });
    }
  });

  adminRouter.get('/experiences', async (_req, res) => {
    try {
      await ensureExtendedSchema();
      const rows = await db
        .select()
        .from(experiences)
        .orderBy(desc(experiences.isCurrent), asc(experiences.sortOrder), desc(experiences.startDate));
      res.json(rows);
    } catch (error) {
      console.error('Experiences fetch failed:', error);
      res.status(500).json({ error: 'Failed to load experiences.' });
    }
  });

  adminRouter.post('/experiences', async (req: AuthRequest, res) => {
    const parsed = experienceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid experience entry.' });
      return;
    }
    try {
      const [row] = await db.insert(experiences).values(parsed.data).returning();
      await logAdminAction(req, 'create', 'experience', `Added role "${row.role}" at ${row.organization}.`);
      res.status(201).json(row);
    } catch (error) {
      console.error('Experience create failed:', error);
      res.status(500).json({ error: 'Failed to create experience entry.' });
    }
  });

  adminRouter.put('/experiences/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    const parsed = experienceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid experience entry.' });
      return;
    }
    try {
      const [row] = await db
        .update(experiences)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(experiences.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      await logAdminAction(req, 'update', 'experience', `Updated role "${row.role}" at ${row.organization}.`);
      res.json(row);
    } catch (error) {
      console.error('Experience update failed:', error);
      res.status(500).json({ error: 'Failed to update experience entry.' });
    }
  });

  adminRouter.delete('/experiences/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      const [deleted] = await db
        .delete(experiences)
        .where(eq(experiences.id, id))
        .returning({ role: experiences.role });
      if (deleted) {
        await logAdminAction(req, 'delete', 'experience', `Removed role "${deleted.role}".`);
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Experience delete failed:', error);
      res.status(500).json({ error: 'Failed to delete experience entry.' });
    }
  });

  // GitHub Repository Manager (server-side token only — never exposes secrets to browser)
  const getOrCreateGithubConfig = async () => {
    const rows = await db.select().from(githubConfig).orderBy(asc(githubConfig.id)).limit(1);
    if (rows[0]) return rows[0];
    const [created] = await db
      .insert(githubConfig)
      .values({
        connected: false,
        username: (process.env['GITHUB_USERNAME'] || '').trim(),
        autoSyncMinutes: 15,
      })
      .returning();
    return created;
  };

  adminRouter.get('/github/status', async (req, res) => {
    try {
      const cfg = await getOrCreateGithubConfig();
      const cachedRepos = (Array.isArray(cfg.cachedReposJson)
        ? cfg.cachedReposJson
        : []) as unknown as GithubRepoSummary[];
      const cachedProfile = (cfg.cachedProfileJson ?? null) as unknown as GithubProfileInfo | null;
      const hasToken = hasGithubServerToken();
      const oauthSid = req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined;
      const oauthSession = getGithubSession(oauthSid);
      const rl = getLastRateLimit();
      const authMode = !cfg.connected && !oauthSession
        ? 'disconnected'
        : oauthSession
          ? 'oauth'
          : hasToken
            ? 'token'
            : 'public';
      res.json({
        connected: cfg.connected || Boolean(oauthSession),
        username: cfg.username || oauthSession?.login || '',
        hasServerToken: hasToken,
        oauthConfigured: hasGithubOAuthConfig(),
        oauthConnected: Boolean(oauthSession),
        oauthLogin: oauthSession?.login || '',
        authMode,
        autoSyncMinutes: cfg.autoSyncMinutes,
        lastSyncedAt: cfg.lastSyncedAt ? cfg.lastSyncedAt.toISOString() : null,
        lastSyncStatus: cfg.lastSyncStatus,
        lastSyncError: cfg.lastSyncError,
        rateLimitRemaining: rl.remaining,
        rateLimitResetAt: rl.resetAt,
        profile: cachedProfile,
        stats: computeGithubOverview(cachedRepos),
      });
    } catch (error) {
      console.error('GitHub status fetch failed:', error);
      res.status(500).json({ error: 'Failed to read GitHub integration status.' });
    }
  });

  adminRouter.post('/github/connect', async (req: AuthRequest, res) => {
    const parsed = githubConnectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid GitHub username.' });
      return;
    }
    try {
      const cfg = await getOrCreateGithubConfig();
      const oauthSession = getGithubSession(req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined);
      const syncResult = await syncGithubAccount(parsed.data.username, oauthSession?.accessToken);
      if (!syncResult.ok) {
        await db
          .update(githubConfig)
          .set({
            username: parsed.data.username,
            autoSyncMinutes: parsed.data.autoSyncMinutes,
            lastSyncStatus: 'error',
            lastSyncError: syncResult.error,
            updatedAt: new Date(),
          })
          .where(eq(githubConfig.id, cfg.id));
        res.status(400).json({ error: syncResult.error });
        return;
      }

      await db
        .update(githubConfig)
        .set({
          connected: true,
          username: syncResult.profile?.login || parsed.data.username,
          autoSyncMinutes: parsed.data.autoSyncMinutes,
          lastSyncedAt: new Date(),
          lastSyncStatus: 'ok',
          lastSyncError: '',
          cachedReposJson: syncResult.repos as unknown as Array<Record<string, unknown>>,
          cachedProfileJson: syncResult.profile as unknown as Record<string, unknown>,
          updatedAt: new Date(),
        })
        .where(eq(githubConfig.id, cfg.id));

      await logAdminAction(
        req,
        'connect',
        'github',
        `Connected GitHub account "@${syncResult.profile?.login || parsed.data.username}" (${syncResult.repos.length} repos synced).`,
      );
      res.json({
        ok: true,
        username: syncResult.profile?.login || parsed.data.username,
        repoCount: syncResult.repos.length,
      });
    } catch (error) {
      console.error('GitHub connect failed:', error);
      res.status(500).json({ error: 'Failed to connect GitHub account.' });
    }
  });

  adminRouter.post('/github/disconnect', async (req: AuthRequest, res) => {
    try {
      const cfg = await getOrCreateGithubConfig();
      await db
        .update(githubConfig)
        .set({
          connected: false,
          lastSyncStatus: 'disconnected',
          lastSyncError: '',
          cachedReposJson: [],
          cachedProfileJson: null,
          updatedAt: new Date(),
        })
        .where(eq(githubConfig.id, cfg.id));
      await logAdminAction(req, 'disconnect', 'github', 'Disconnected GitHub account cache.');
      res.json({ ok: true });
    } catch (error) {
      console.error('GitHub disconnect failed:', error);
      res.status(500).json({ error: 'Failed to disconnect GitHub account.' });
    }
  });

  adminRouter.get('/github/repos', async (_req, res) => {
    try {
      const cfg = await getOrCreateGithubConfig();
      const repos = (Array.isArray(cfg.cachedReposJson)
        ? cfg.cachedReposJson
        : []) as unknown as GithubRepoSummary[];
      res.json({
        connected: cfg.connected,
        username: cfg.username,
        lastSyncedAt: cfg.lastSyncedAt ? cfg.lastSyncedAt.toISOString() : null,
        repos,
        stats: computeGithubOverview(repos),
      });
    } catch (error) {
      console.error('GitHub repos read failed:', error);
      res.status(500).json({ error: 'Failed to load cached repositories.' });
    }
  });

  adminRouter.post('/github/sync', async (req: AuthRequest, res) => {
    try {
      const cfg = await getOrCreateGithubConfig();
      const oauthSession = getGithubSession(req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined);
      const targetUser = cfg.username || oauthSession?.login || '';
      if (!targetUser) {
        res.status(400).json({ error: 'Connect a GitHub account first.' });
        return;
      }
      const syncResult = await syncGithubAccount(targetUser, oauthSession?.accessToken);
      if (!syncResult.ok) {
        await db
          .update(githubConfig)
          .set({
            lastSyncStatus: 'error',
            lastSyncError: syncResult.error,
            updatedAt: new Date(),
          })
          .where(eq(githubConfig.id, cfg.id));
        res.status(502).json({ error: syncResult.error });
        return;
      }
      await db
        .update(githubConfig)
        .set({
          connected: true,
          username: syncResult.profile?.login || targetUser,
          lastSyncedAt: new Date(),
          lastSyncStatus: 'ok',
          lastSyncError: '',
          cachedReposJson: syncResult.repos as unknown as Array<Record<string, unknown>>,
          cachedProfileJson: syncResult.profile as unknown as Record<string, unknown>,
          updatedAt: new Date(),
        })
        .where(eq(githubConfig.id, cfg.id));
      await logAdminAction(req, 'sync', 'github', `Synced ${syncResult.repos.length} repositories for @${targetUser}.`);
      res.json({
        ok: true,
        repoCount: syncResult.repos.length,
        lastSyncedAt: new Date().toISOString(),
        stats: computeGithubOverview(syncResult.repos),
      });
    } catch (error) {
      console.error('GitHub sync failed:', error);
      res.status(500).json({ error: 'GitHub synchronization failed.' });
    }
  });

  adminRouter.get('/github/repos/:owner/:repo/details', async (req, res) => {
    const { owner, repo } = req.params;
    try {
      const oauthSession = getGithubSession(req.cookies?.[GITHUB_SESSION_COOKIE_NAME] as string | undefined);
      const result = await fetchGithubRepoDetail(owner, repo, oauthSession?.accessToken);
      if (!result.ok || !result.detail) {
        res.status(404).json({ error: result.error || 'Repository details unavailable.' });
        return;
      }
      res.json(result.detail);
    } catch (error) {
      console.error('GitHub repo detail failed:', error);
      res.status(500).json({ error: 'Failed to load repository details.' });
    }
  });

  // Portfolio Project <-> GitHub Repository links
  adminRouter.get('/github/links', async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(githubProjectLinks)
        .orderBy(desc(githubProjectLinks.linkedAt));
      res.json(rows);
    } catch (error) {
      console.error('GitHub links fetch failed:', error);
      res.status(500).json({ error: 'Failed to load linked repositories.' });
    }
  });

  adminRouter.post('/github/links', async (req: AuthRequest, res) => {
    const parsed = githubProjectLinkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid repository link.' });
      return;
    }
    try {
      const [proj] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.id, parsed.data.projectId))
        .limit(1);
      if (!proj) {
        res.status(400).json({ error: 'Selected portfolio project does not exist.' });
        return;
      }
      const existing = await db
        .select()
        .from(githubProjectLinks)
        .where(eq(githubProjectLinks.repoFullName, parsed.data.repoFullName))
        .limit(1);
      if (existing[0]) {
        const [updated] = await db
          .update(githubProjectLinks)
          .set({ ...parsed.data, linkedAt: new Date() })
          .where(eq(githubProjectLinks.id, existing[0].id))
          .returning();
        await logAdminAction(req, 'update', 'github', `Updated link for ${updated.repoFullName}.`);
        res.json(updated);
      } else {
        const [created] = await db.insert(githubProjectLinks).values(parsed.data).returning();
        await logAdminAction(req, 'link', 'github', `Linked ${created.repoFullName} to project #${created.projectId}.`);
        res.status(201).json(created);
      }
    } catch (error) {
      console.error('GitHub link save failed:', error);
      res.status(500).json({ error: 'Failed to link repository.' });
    }
  });

  adminRouter.patch('/github/links/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      const patch: Partial<typeof githubProjectLinks.$inferInsert> = {};
      if (typeof req.body?.isPublic === 'boolean') patch.isPublic = req.body.isPublic;
      if (typeof req.body?.showStats === 'boolean') patch.showStats = req.body.showStats;
      if (typeof req.body?.showDescription === 'boolean') patch.showDescription = req.body.showDescription;
      if (typeof req.body?.showLanguage === 'boolean') patch.showLanguage = req.body.showLanguage;
      const [row] = await db
        .update(githubProjectLinks)
        .set(patch)
        .where(eq(githubProjectLinks.id, id))
        .returning();
      if (!row) { res.status(404).json({ error: 'Not found.' }); return; }
      res.json(row);
    } catch (error) {
      console.error('GitHub link update failed:', error);
      res.status(500).json({ error: 'Failed to update link visibility.' });
    }
  });

  adminRouter.delete('/github/links/:id', async (req: AuthRequest, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) { res.status(400).json({ error: 'Invalid ID.' }); return; }
    try {
      const [deleted] = await db
        .delete(githubProjectLinks)
        .where(eq(githubProjectLinks.id, id))
        .returning({ repoFullName: githubProjectLinks.repoFullName });
      if (deleted) {
        await logAdminAction(req, 'unlink', 'github', `Removed link for ${deleted.repoFullName}.`);
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('GitHub link delete failed:', error);
      res.status(500).json({ error: 'Failed to remove link.' });
    }
  });

  app.use('/api/admin', adminRouter);

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOUBHIK OS server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
