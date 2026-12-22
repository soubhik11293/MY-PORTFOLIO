export type ThemeId = 'emerald' | 'amber' | 'monochrome';

export type ModuleId =
  | 'home'
  | 'profile'
  | 'about'
  | 'skills'
  | 'projects'
  | 'research'
  | 'journey'
  | 'achievements'
  | 'contact'
  | 'system';

export type AnimationIntensity = 'minimal' | 'balanced' | 'cinematic';
export type ReducedMotionPolicy = 'auto' | 'always' | 'off';

export type PortraitMode =
  | 'chiaroscuro_depth'
  | 'holographic_matrix'
  | 'neural_relief'
  | 'minimal_monochrome';

export type PortraitPresentation = 'interactive' | 'subtle' | 'static';
export type FontPreset = 'mono_editorial' | 'clean_sans' | 'technical';
export type MediaCategory = 'general' | 'portrait' | 'project' | 'research' | 'certificate' | 'seo';

export interface AdminActivityLogData {
  id: number;
  actorEmail: string;
  action: string;
  module: string;
  summary: string;
  createdAt: string;
}

export interface NavigationItemData {
  id: number;
  label: string;
  sectionId: string;
  sortOrder: number;
  isEnabled: boolean;
  createdAt?: string;
}

export interface MediaAssetData {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  category: MediaCategory | string;
  url: string;
  createdAt: string;
}

export interface AdminAccountSummary {
  id: number;
  email: string;
  displayName: string;
  role: string;
  lastLoginAt: string;
  createdAt: string;
}

export interface ProfileData {
  id: number;
  fullName: string;
  handle: string;
  title: string;
  location: string;
  availabilityStatus: string;
  shortIntro: string;
  biography: string;
  philosophy: string;
  futureAmbitions: string;
  principles: string[];
  technicalInterests: string[];
  currentLearningAreas: string[];
  photoUrl: string;
  resumeUrl?: string;
  portraitMode: PortraitMode;
  portraitEffectsEnabled: boolean;
  portraitParallaxStrength: number;
  portraitLightIntensity: number;
  portraitDesktopMode: PortraitPresentation;
  portraitMobileMode: PortraitPresentation;
  contactEmail: string;
  githubUsername: string;
  updatedAt: string;
}

export interface SocialLinkData {
  id: number;
  label: string;
  platform: string;
  url: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface SkillData {
  id: number;
  name: string;
  category: string;
  level: number;
  levelLabel: string;
  description: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface ProjectData {
  id: number;
  code: string;
  name: string;
  category: string;
  summary: string;
  description: string;
  techStack: string[];
  imageUrl: string;
  videoUrl: string;
  repoUrl: string;
  liveUrl: string;
  status: string;
  featured: boolean;
  isPublished: boolean;
  createdDate: string;
  sortOrder: number;
  updatedAt: string;
}

export interface ResearchData {
  id: number;
  code: string;
  title: string;
  category: string;
  status: string;
  summary: string;
  technicalNotes: string;
  documentUrl: string;
  publicationUrl: string;
  progress: number;
  keywords: string[];
  isPublished: boolean;
  updatedAt: string;
}

export interface EducationData {
  id: number;
  institution: string;
  degree: string;
  field: string;
  period: string;
  location: string;
  description: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface TimelineData {
  id: number;
  dateLabel: string;
  title: string;
  kind: string;
  summary: string;
  details: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface AchievementData {
  id: number;
  title: string;
  issuer: string;
  kind: string;
  dateLabel: string;
  credentialId: string;
  description: string;
  documentUrl: string;
  verifyUrl: string;
  additionalInfo?: string;
  featured?: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export interface ExperienceData {
  id: number;
  role: string;
  organization: string;
  experienceType: string;
  experienceCategory?: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
  responsibilities: string[];
  technologies: string[];
  documentUrl: string;
  organizationUrl: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GithubRepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  description: string;
  isPrivate: boolean;
  primaryLanguage: string;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  url: string;
  updatedAt: string;
  pushedAt: string;
  archived: boolean;
  topics: string[];
}

export interface GithubProfileInfo {
  login: string;
  name: string;
  avatarUrl: string;
  bio: string;
  publicRepos: number;
  followers: number;
  following: number;
  htmlUrl: string;
}

export interface GithubOverviewStats {
  totalRepos: number;
  publicRepos: number;
  privateRepos: number;
  totalStars: number;
  totalForks: number;
  totalOpenIssues: number;
  languages: Array<{ language: string; count: number; percentage: number }>;
  recentlyUpdated: GithubRepoSummary[];
}

export interface GithubRepoDetail {
  repo: GithubRepoSummary;
  readme: string | null;
  languages: Array<{ language: string; bytes: number; percentage: number }>;
  branches: Array<{ name: string; protected: boolean }>;
  commits: Array<{ sha: string; message: string; author: string; date: string; url: string }>;
  issuesAndPrs: Array<{ number: number; title: string; state: string; isPullRequest: boolean; author: string; createdAt: string; url: string }>;
  releases: Array<{ tagName: string; name: string; publishedAt: string; url: string; draft: boolean; prerelease: boolean }>;
  errors: string[];
}

export interface GithubProjectLinkData {
  id: number;
  repoFullName: string;
  repoName: string;
  repoUrl: string;
  projectId: number;
  showStats: boolean;
  showDescription: boolean;
  showLanguage: boolean;
  isPublic: boolean;
  linkedAt?: string;
}

export interface GithubConnectionStatus {
  connected: boolean;
  username: string;
  hasServerToken: boolean;
  oauthConfigured: boolean;
  oauthConnected?: boolean;
  oauthLogin?: string;
  authMode: 'oauth' | 'token' | 'public' | 'disconnected';
  autoSyncMinutes: number;
  lastSyncedAt: string | null;
  lastSyncStatus: string;
  lastSyncError: string;
  rateLimitRemaining: number | null;
  rateLimitResetAt: string | null;
  profile: GithubProfileInfo | null;
  stats: GithubOverviewStats;
}

export interface ActivityEntry {
  id: number;
  activityDate: string;
  count: number;
  source: string;
  note: string;
}

export interface ContactMessageData {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface WebsiteSettingsData {
  id: number;
  siteTitle: string;
  siteSubtitle: string;
  systemVersion: string;
  defaultTheme: ThemeId;
  bootEnabled: boolean;
  bootDurationMs: number;
  bootTitle: string;
  bootSubtitle: string;
  bootLines: string[];
  matrixBackground: boolean;
  enableAnimations: boolean;
  animationIntensity: AnimationIntensity;
  particleDensity: number;
  rotationSpeed: number;
  neuralMovement: boolean;
  reducedMotionMode: ReducedMotionPolicy;
  defaultSoundEnabled: boolean;
  visibleSections: Record<string, boolean>;
  sectionOrder?: string[];
  metaDescription?: string;
  ogImageUrl?: string;
  faviconUrl?: string;
  canonicalUrl?: string;
  fontPreset?: FontPreset;
  customAccentHex?: string;
  updatedAt: string;
}

export interface PublicPortfolioPayload {
  profile: ProfileData | null;
  socialLinks: SocialLinkData[];
  skills: SkillData[];
  projects: ProjectData[];
  research: ResearchData[];
  education: EducationData[];
  timeline: TimelineData[];
  achievements: AchievementData[];
  experiences?: ExperienceData[];
  githubProjectLinks?: GithubProjectLinkData[];
  activityLog: ActivityEntry[];
  navigationItems?: NavigationItemData[];
  settings: WebsiteSettingsData;
  githubLive: {
    connected: boolean;
    username: string;
    sourceLabel: string;
    repos: Array<{
      name: string;
      description: string;
      language: string;
      stars: number;
      url: string;
      updatedAt: string;
    }>;
  };
  stats: {
    totalProjects: number;
    totalResearch: number;
    totalSkills: number;
    totalCertifications: number;
    lastUpdated: string;
  };
}
