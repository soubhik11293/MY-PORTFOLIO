import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  role: text('role').notNull().default('admin'),
  displayName: text('display_name').notNull().default('Administrator'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at').defaultNow().notNull(),
});

export const profile = pgTable('profile', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  handle: text('handle').notNull().default('SOUBHIK'),
  title: text('title').notNull(),
  location: text('location').notNull(),
  availabilityStatus: text('availability_status').notNull().default('Open to Research & Engineering'),
  shortIntro: text('short_intro').notNull(),
  biography: text('biography').notNull(),
  philosophy: text('philosophy').notNull().default(''),
  futureAmbitions: text('future_ambitions').notNull().default(''),
  principles: jsonb('principles').$type<string[]>().notNull().default([
    'Build with clarity',
    'Prioritize speed and usability',
    'Reduce unnecessary complexity',
    'Ship stable and maintainable systems',
    'Design reproducible experiments',
    'Think in systems, not isolated demos',
  ]),
  technicalInterests: jsonb('technical_interests').$type<string[]>().notNull().default([]),
  currentLearningAreas: jsonb('current_learning_areas').$type<string[]>().notNull().default([]),
  photoUrl: text('photo_url').notNull().default(''),
  resumeUrl: text('resume_url').notNull().default(''),
  portraitMode: text('portrait_mode').notNull().default('chiaroscuro_depth'),
  portraitEffectsEnabled: boolean('portrait_effects_enabled').notNull().default(true),
  portraitParallaxStrength: integer('portrait_parallax_strength').notNull().default(60),
  portraitLightIntensity: integer('portrait_light_intensity').notNull().default(70),
  portraitDesktopMode: text('portrait_desktop_mode').notNull().default('interactive'),
  portraitMobileMode: text('portrait_mobile_mode').notNull().default('subtle'),
  contactEmail: text('contact_email').notNull().default(''),
  githubUsername: text('github_username').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const socialLinks = pgTable('social_links', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  platform: text('platform').notNull(),
  url: text('url').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
});

export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  level: integer('level').notNull().default(50),
  levelLabel: text('level_label').notNull().default('Administrator-defined'),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  techStack: jsonb('tech_stack').$type<string[]>().notNull().default([]),
  imageUrl: text('image_url').notNull().default(''),
  videoUrl: text('video_url').notNull().default(''),
  repoUrl: text('repo_url').notNull().default(''),
  liveUrl: text('live_url').notNull().default(''),
  status: text('status').notNull().default('In Development'),
  featured: boolean('featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  createdDate: text('created_date').notNull().default('2026-01'),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const research = pgTable('research', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  status: text('status').notNull().default('Active Investigation'),
  summary: text('summary').notNull(),
  technicalNotes: text('technical_notes').notNull().default(''),
  documentUrl: text('document_url').notNull().default(''),
  publicationUrl: text('publication_url').notNull().default(''),
  progress: integer('progress').notNull().default(0),
  keywords: jsonb('keywords').$type<string[]>().notNull().default([]),
  isPublished: boolean('is_published').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const education = pgTable('education', {
  id: serial('id').primaryKey(),
  institution: text('institution').notNull(),
  degree: text('degree').notNull(),
  field: text('field').notNull().default(''),
  period: text('period').notNull(),
  location: text('location').notNull().default(''),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
});

export const timeline = pgTable('timeline', {
  id: serial('id').primaryKey(),
  dateLabel: text('date_label').notNull(),
  title: text('title').notNull(),
  kind: text('kind').notNull().default('Milestone'),
  summary: text('summary').notNull(),
  details: text('details').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
});

export const achievements = pgTable('achievements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  issuer: text('issuer').notNull(),
  kind: text('kind').notNull().default('Certification'),
  dateLabel: text('date_label').notNull(),
  credentialId: text('credential_id').notNull().default(''),
  description: text('description').notNull().default(''),
  documentUrl: text('document_url').notNull().default(''),
  verifyUrl: text('verify_url').notNull().default(''),
  additionalInfo: text('additional_info').notNull().default(''),
  featured: boolean('featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const activityLog = pgTable('activity_log', {
  id: serial('id').primaryKey(),
  activityDate: text('activity_date').notNull().unique(),
  count: integer('count').notNull().default(0),
  source: text('source').notNull().default('manual'),
  note: text('note').notNull().default(''),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('unread'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  siteTitle: text('site_title').notNull().default('SOUBHIK OS'),
  siteSubtitle: text('site_subtitle').notNull().default('Personal Operating Environment'),
  systemVersion: text('system_version').notNull().default('2.0'),
  defaultTheme: text('default_theme').notNull().default('emerald'),
  bootEnabled: boolean('boot_enabled').notNull().default(true),
  bootDurationMs: integer('boot_duration_ms').notNull().default(3200),
  bootTitle: text('boot_title').notNull().default('SOUBHIK OS'),
  bootSubtitle: text('boot_subtitle').notNull().default('PERSONAL OPERATING ENVIRONMENT'),
  bootLines: jsonb('boot_lines').$type<string[]>().notNull().default([
    'Initialize kernel',
    'Verify interface components',
    'Load profile information',
    'Connect project archive',
    'Initialize 3D rendering engine',
    'Load research modules',
    'Initialize navigation environment',
    'Synchronize public content',
    'Enter SOUBHIK OS',
  ]),
  matrixBackground: boolean('matrix_background').notNull().default(true),
  enableAnimations: boolean('enable_animations').notNull().default(true),
  animationIntensity: text('animation_intensity').notNull().default('balanced'),
  particleDensity: integer('particle_density').notNull().default(65),
  rotationSpeed: integer('rotation_speed').notNull().default(100),
  neuralMovement: boolean('neural_movement').notNull().default(true),
  reducedMotionMode: text('reduced_motion_mode').notNull().default('auto'),
  defaultSoundEnabled: boolean('default_sound_enabled').notNull().default(false),
  visibleSections: jsonb('visible_sections').$type<Record<string, boolean>>().notNull().default({
    profile: true,
    biography: true,
    principles: true,
    metrics: true,
    skills: true,
    journey: true,
    projects: true,
    research: true,
    github: true,
    contact: true,
  }),
  sectionOrder: jsonb('section_order').$type<string[]>().notNull().default([
    'biography',
    'principles',
    'metrics',
    'skills',
    'journey',
    'projects',
    'research',
    'github',
    'contact',
  ]),
  metaDescription: text('meta_description').notNull().default(
    'Personal digital operating system portfolio of Soubhik Roy — AI/ML research, medical imaging, computer vision, and full-stack software systems.',
  ),
  ogImageUrl: text('og_image_url').notNull().default(''),
  faviconUrl: text('favicon_url').notNull().default(''),
  canonicalUrl: text('canonical_url').notNull().default(''),
  fontPreset: text('font_preset').notNull().default('mono_editorial'),
  customAccentHex: text('custom_accent_hex').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const uploadedAssets = pgTable('uploaded_assets', {
  id: text('id').primaryKey(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  category: text('category').notNull().default('general'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminActivityLogs = pgTable('admin_activity_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull().default('admin'),
  action: text('action').notNull(),
  module: text('module').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const navigationItems = pgTable('navigation_items', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  sectionId: text('section_id').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isEnabled: boolean('is_enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const experiences = pgTable('experiences', {
  id: serial('id').primaryKey(),
  role: text('role').notNull(),
  organization: text('organization').notNull(),
  experienceType: text('experience_type').notNull().default('Full-time'),
  experienceCategory: text('experience_category').notNull().default('Professional Experience'),
  location: text('location').notNull().default(''),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull().default(''),
  isCurrent: boolean('is_current').notNull().default(false),
  description: text('description').notNull().default(''),
  responsibilities: jsonb('responsibilities').$type<string[]>().notNull().default([]),
  technologies: jsonb('technologies').$type<string[]>().notNull().default([]),
  documentUrl: text('document_url').notNull().default(''),
  organizationUrl: text('organization_url').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const githubConfig = pgTable('github_config', {
  id: serial('id').primaryKey(),
  connected: boolean('connected').notNull().default(false),
  username: text('username').notNull().default(''),
  autoSyncMinutes: integer('auto_sync_minutes').notNull().default(15),
  lastSyncedAt: timestamp('last_synced_at'),
  lastSyncStatus: text('last_sync_status').notNull().default('idle'),
  lastSyncError: text('last_sync_error').notNull().default(''),
  cachedReposJson: jsonb('cached_repos_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
  cachedProfileJson: jsonb('cached_profile_json').$type<Record<string, unknown> | null>().default(null),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const githubProjectLinks = pgTable('github_project_links', {
  id: serial('id').primaryKey(),
  repoFullName: text('repo_full_name').notNull().unique(),
  repoName: text('repo_name').notNull(),
  repoUrl: text('repo_url').notNull(),
  projectId: integer('project_id').notNull(),
  showStats: boolean('show_stats').notNull().default(true),
  showDescription: boolean('show_description').notNull().default(true),
  showLanguage: boolean('show_language').notNull().default(true),
  isPublic: boolean('is_public').notNull().default(true),
  linkedAt: timestamp('linked_at').defaultNow().notNull(),
});
