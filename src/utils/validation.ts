import { z } from 'zod';

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .max(1000)
  .refine((val) => isSafeUrl(val), { message: 'URL must start with https://, http://, mailto:, or /' });

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters).').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  subject: z.string().trim().min(2, 'Please enter a subject.').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters long.').max(4000),
  website: z.string().max(0).optional().default(''),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(160),
  handle: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(200),
  location: z.string().trim().min(1).max(160),
  availabilityStatus: z.string().trim().min(1).max(160),
  shortIntro: z.string().trim().min(1).max(1000),
  biography: z.string().trim().min(1).max(8000),
  philosophy: z.string().max(4000).default(''),
  futureAmbitions: z.string().max(4000).default(''),
  principles: z.array(z.string().trim().min(1).max(160)).max(12).optional(),
  technicalInterests: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  currentLearningAreas: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  photoUrl: safeUrlSchema.default(''),
  resumeUrl: safeUrlSchema.default(''),
  portraitMode: z.enum(['chiaroscuro_depth', 'holographic_matrix', 'neural_relief', 'minimal_monochrome']).default('chiaroscuro_depth'),
  portraitEffectsEnabled: z.boolean().default(true),
  portraitParallaxStrength: z.number().int().min(0).max(100).default(60),
  portraitLightIntensity: z.number().int().min(0).max(100).default(70),
  portraitDesktopMode: z.enum(['interactive', 'subtle', 'static']).default('interactive'),
  portraitMobileMode: z.enum(['interactive', 'subtle', 'static']).default('subtle'),
  contactEmail: z.string().trim().max(180).default(''),
  githubUsername: z.string().trim().max(100).default(''),
});

export const skillInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(120),
  level: z.number().int().min(0).max(100),
  levelLabel: z.string().trim().max(80).default('Administrator-defined'),
  description: z.string().max(1000).default(''),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const projectInputSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(2).max(600),
  description: z.string().trim().min(2).max(10000),
  techStack: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  imageUrl: safeUrlSchema.default(''),
  videoUrl: safeUrlSchema.default(''),
  repoUrl: safeUrlSchema.default(''),
  liveUrl: safeUrlSchema.default(''),
  status: z.string().trim().min(1).max(80).default('In Development'),
  featured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  createdDate: z.string().trim().max(40).default('2026-01'),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

export const researchInputSchema = z.object({
  code: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  status: z.string().trim().min(1).max(80).default('Active Investigation'),
  summary: z.string().trim().min(2).max(1500),
  technicalNotes: z.string().max(10000).default(''),
  documentUrl: safeUrlSchema.default(''),
  publicationUrl: safeUrlSchema.default(''),
  progress: z.number().int().min(0).max(100).default(0),
  keywords: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  isPublished: z.boolean().default(true),
});

export const educationInputSchema = z.object({
  institution: z.string().trim().min(1).max(200),
  degree: z.string().trim().min(1).max(200),
  field: z.string().max(160).default(''),
  period: z.string().trim().min(1).max(80),
  location: z.string().max(120).default(''),
  description: z.string().max(2000).default(''),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const timelineInputSchema = z.object({
  dateLabel: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  kind: z.string().trim().min(1).max(80).default('Milestone'),
  summary: z.string().trim().min(1).max(1000),
  details: z.string().max(4000).default(''),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const achievementInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  issuer: z.string().trim().min(1).max(160),
  kind: z.string().trim().min(1).max(80).default('Certifications'),
  dateLabel: z.string().trim().min(1).max(80),
  credentialId: z.string().max(120).default(''),
  description: z.string().max(2000).default(''),
  documentUrl: safeUrlSchema.default(''),
  verifyUrl: safeUrlSchema.default(''),
  additionalInfo: z.string().max(2000).default(''),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const experienceInputSchema = z.object({
  role: z.string().trim().min(1, 'Role or position is required.').max(180),
  organization: z.string().trim().min(1, 'Organization is required.').max(180),
  experienceType: z.string().trim().min(1).max(80).default('Full-time'),
  experienceCategory: z.string().trim().min(1).max(80).default('Professional Experience'),
  location: z.string().trim().max(160).default(''),
  startDate: z.string().trim().min(1, 'Start date is required.').max(60),
  endDate: z.string().trim().max(60).default(''),
  isCurrent: z.boolean().default(false),
  description: z.string().max(4000).default(''),
  responsibilities: z.array(z.string().trim().min(1).max(300)).max(25).default([]),
  technologies: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  documentUrl: safeUrlSchema.default(''),
  organizationUrl: safeUrlSchema.default(''),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const githubConnectSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'GitHub username is required.')
    .max(60)
    .regex(/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/, 'Enter a valid GitHub username.'),
  autoSyncMinutes: z.number().int().min(5).max(180).default(15),
});

export const githubProjectLinkSchema = z.object({
  repoFullName: z
    .string()
    .trim()
    .min(3)
    .max(180)
    .regex(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/, 'Repository name must be in owner/repo format.'),
  repoName: z.string().trim().min(1).max(120),
  repoUrl: safeUrlSchema.refine((u) => u.startsWith('https://github.com/'), {
    message: 'Repository URL must point to https://github.com/',
  }),
  projectId: z.number().int().positive('Select a valid portfolio project.'),
  showStats: z.boolean().default(true),
  showDescription: z.boolean().default(true),
  showLanguage: z.boolean().default(true),
  isPublic: z.boolean().default(true),
});

export const socialLinkInputSchema = z.object({
  label: z.string().trim().min(1).max(80),
  platform: z.string().trim().min(1).max(60),
  url: safeUrlSchema.refine((u) => u.trim().length > 0, { message: 'URL is required.' }),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(true),
});

export const ALLOWED_NAV_SECTION_IDS = [
  'sec-profile',
  'sec-about',
  'sec-skills',
  'sec-projects',
  'sec-research',
  'sec-journey',
  'sec-activity',
  'sec-contact',
] as const;

export const mediaCategorySchema = z.enum([
  'general',
  'portrait',
  'project',
  'research',
  'certificate',
  'seo',
]);

export const navigationItemInputSchema = z.object({
  label: z.string().trim().min(1, 'Navigation label is required.').max(40),
  sectionId: z.enum(ALLOWED_NAV_SECTION_IDS),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isEnabled: z.boolean().default(true),
});

export const hexAccentSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || /^#[0-9a-fA-F]{6}$/.test(val), {
    message: 'Custom accent color must be empty or a 6-digit hex code (e.g. #38c976).',
  });

export const settingsUpdateSchema = z.object({
  siteTitle: z.string().trim().min(1).max(80),
  siteSubtitle: z.string().trim().max(160),
  systemVersion: z.string().trim().min(1).max(30),
  defaultTheme: z.enum(['emerald', 'amber', 'monochrome']),
  bootEnabled: z.boolean(),
  bootDurationMs: z.number().int().min(1200).max(9000).default(3200),
  bootTitle: z.string().trim().min(1).max(80),
  bootSubtitle: z.string().trim().max(160),
  bootLines: z.array(z.string().trim().min(1).max(140)).min(1).max(12),
  matrixBackground: z.boolean(),
  enableAnimations: z.boolean(),
  animationIntensity: z.enum(['minimal', 'balanced', 'cinematic']).default('balanced'),
  particleDensity: z.number().int().min(10).max(100).default(65),
  rotationSpeed: z.number().int().min(0).max(200).default(100),
  neuralMovement: z.boolean().default(true),
  reducedMotionMode: z.enum(['auto', 'always', 'off']).default('auto'),
  defaultSoundEnabled: z.boolean().default(false),
  visibleSections: z.record(z.string(), z.boolean()),
  sectionOrder: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  metaDescription: z.string().trim().max(320).optional(),
  ogImageUrl: safeUrlSchema.optional(),
  faviconUrl: safeUrlSchema.optional(),
  canonicalUrl: safeUrlSchema.optional(),
  fontPreset: z.enum(['mono_editorial', 'clean_sans', 'technical']).optional(),
  customAccentHex: hexAccentSchema.optional(),
});

export const activityEntrySchema = z.object({
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.'),
  count: z.number().int().min(0).max(100),
  source: z.string().trim().max(40).default('manual'),
  note: z.string().trim().max(200).default(''),
});

export const sanitizeCsvLine = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
