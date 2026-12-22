export type AdminModuleGroup = 'core' | 'content' | 'appearance' | 'system';
export type AdminModuleStatus = 'implemented' | 'planned';

export type ImplementedAdminTab =
  | 'overview'
  | 'profile'
  | 'identity'
  | 'skills'
  | 'projects'
  | 'research'
  | 'journey'
  | 'achievements'
  | 'achievements_experience'
  | 'github'
  | 'messages'
  | 'media'
  | 'navigation'
  | 'animations'
  | 'appearance'
  | 'seo'
  | 'security'
  | 'extensions';

export interface AdminModuleDef {
  id: string;
  label: string;
  group: AdminModuleGroup;
  description: string;
  status: AdminModuleStatus;
  permission: 'admin' | 'super_admin';
  order: number;
  version: string;
}

export const ADMIN_GROUP_LABELS: Record<AdminModuleGroup, string> = {
  core: 'Core',
  content: 'Content Modules',
  appearance: 'Appearance & UX',
  system: 'System & Extensions',
};

export const ADMIN_GROUP_ORDER: ReadonlyArray<AdminModuleGroup> = [
  'core',
  'content',
  'appearance',
  'system',
];

/**
 * Single source of truth for the SOUBHIK OS Admin Control Center.
 * New future modules register here with metadata so navigation, permissions,
 * and the Extensions Registry stay automatically synchronized.
 */
export const ADMIN_MODULES: ReadonlyArray<AdminModuleDef> = [
  // Core
  {
    id: 'overview',
    label: 'Overview',
    group: 'core',
    description: 'Database record counts, publishing status, and recent administrator activity.',
    status: 'implemented',
    permission: 'admin',
    order: 10,
    version: '2.0.0',
  },
  {
    id: 'messages',
    label: 'Inbox',
    group: 'core',
    description: 'Read, archive, and delete messages submitted via the public Contact form.',
    status: 'implemented',
    permission: 'admin',
    order: 20,
    version: '2.0.0',
  },

  // Content Modules
  {
    id: 'profile',
    label: 'Profile & Bio',
    group: 'content',
    description: 'Personal details, biography, engineering principles, interests, and social links.',
    status: 'implemented',
    permission: 'admin',
    order: 10,
    version: '2.0.0',
  },
  {
    id: 'identity',
    label: 'Identity Studio',
    group: 'content',
    description: 'Portrait photo upload, monochrome lighting, parallax strength, and presentation mode.',
    status: 'implemented',
    permission: 'admin',
    order: 20,
    version: '2.0.0',
  },
  {
    id: 'skills',
    label: 'Skills Matrix',
    group: 'content',
    description: 'Categorized technical capabilities, proficiency bars, and public visibility.',
    status: 'implemented',
    permission: 'admin',
    order: 30,
    version: '2.0.0',
  },
  {
    id: 'projects',
    label: 'Projects Archive',
    group: 'content',
    description: 'Engineering case studies, tech stacks, images, repositories, and live links.',
    status: 'implemented',
    permission: 'admin',
    order: 40,
    version: '2.0.0',
  },
  {
    id: 'research',
    label: 'Research Lab',
    group: 'content',
    description: 'Active research tracks, technical notes, progress, and document links.',
    status: 'implemented',
    permission: 'admin',
    order: 50,
    version: '2.0.0',
  },
  {
    id: 'journey',
    label: 'Education & Timeline',
    group: 'content',
    description: 'Academic milestones, experience log entries, and chronological roadmap.',
    status: 'implemented',
    permission: 'admin',
    order: 60,
    version: '2.0.0',
  },
  {
    id: 'achievements',
    label: 'Achievements',
    group: 'content',
    description: 'Certifications, recognitions, credential IDs, and verification links.',
    status: 'implemented',
    permission: 'admin',
    order: 70,
    version: '2.0.0',
  },
  {
    id: 'achievements_experience',
    label: 'Achievements & Experience',
    group: 'content',
    description: 'Independent dashboard for credentials, awards, hackathons, and work/research experience.',
    status: 'implemented',
    permission: 'admin',
    order: 75,
    version: '2.2.0',
  },
  {
    id: 'github',
    label: 'GitHub Repository Manager',
    group: 'content',
    description: 'Server-side GitHub OAuth & API sync, inspector, stats, and portfolio project linking.',
    status: 'implemented',
    permission: 'admin',
    order: 78,
    version: '2.2.0',
  },
  {
    id: 'media',
    label: 'Media Library',
    group: 'content',
    description: 'Manage uploaded PNG/JPEG/WebP images and PDF documents stored in PostgreSQL.',
    status: 'implemented',
    permission: 'admin',
    order: 80,
    version: '2.1.0',
  },

  // Appearance & UX
  {
    id: 'appearance',
    label: 'Appearance & Order',
    group: 'appearance',
    description: 'Theme preset, boot sequence lines, section order, and manual activity log.',
    status: 'implemented',
    permission: 'admin',
    order: 10,
    version: '2.0.0',
  },
  {
    id: 'navigation',
    label: 'Navigation Manager',
    group: 'appearance',
    description: 'Add, rename, reorder, and toggle public header anchor links backed by PostgreSQL.',
    status: 'implemented',
    permission: 'admin',
    order: 20,
    version: '2.1.0',
  },
  {
    id: 'animations',
    label: 'Animation Control',
    group: 'appearance',
    description: '3D point-cloud density, rotation speed, boot duration, and reduced-motion policy.',
    status: 'implemented',
    permission: 'admin',
    order: 30,
    version: '2.0.0',
  },
  {
    id: 'seo',
    label: 'SEO & Typography',
    group: 'appearance',
    description: 'Meta description, OpenGraph image, favicon, canonical URL, font preset, and accent hex.',
    status: 'implemented',
    permission: 'admin',
    order: 40,
    version: '2.1.0',
  },

  // System & Extensions
  {
    id: 'security',
    label: 'Activity & Security',
    group: 'system',
    description: 'Database audit trail of admin actions, authorized accounts, and active session info.',
    status: 'implemented',
    permission: 'admin',
    order: 10,
    version: '2.1.0',
  },
  {
    id: 'extensions',
    label: 'Extensions Registry',
    group: 'system',
    description: 'Inspect active modules, planned roadmap extensions, and plugin architecture.',
    status: 'implemented',
    permission: 'admin',
    order: 20,
    version: '2.1.0',
  },

  // Planned future extensions (honestly marked planned — no fake non-working UI)
  {
    id: 'ext_blog',
    label: 'Blog & Articles',
    group: 'content',
    description: 'Long-form technical essays with Markdown editor and draft/publish workflow.',
    status: 'planned',
    permission: 'admin',
    order: 200,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_publications',
    label: 'Publications Index',
    group: 'content',
    description: 'Structured DOI/BibTeX papers archive synced to the Research section.',
    status: 'planned',
    permission: 'admin',
    order: 210,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_testimonials',
    label: 'Testimonials',
    group: 'content',
    description: 'Curated endorsements from collaborators, mentors, and research peers.',
    status: 'planned',
    permission: 'admin',
    order: 220,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_events',
    label: 'Events & Speaking',
    group: 'content',
    description: 'Talks, hackathons, workshops, and conference appearances.',
    status: 'planned',
    permission: 'admin',
    order: 230,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_analytics',
    label: 'Privacy Analytics',
    group: 'system',
    description: 'Cookieless page-view aggregates and outbound project click metrics.',
    status: 'planned',
    permission: 'admin',
    order: 240,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_newsletter',
    label: 'Newsletter & Subscribers',
    group: 'system',
    description: 'Double-opt-in research dispatch list with export and unsubscribe links.',
    status: 'planned',
    permission: 'admin',
    order: 250,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_custom_sections',
    label: 'Custom Content Blocks',
    group: 'appearance',
    description: 'Schema-driven dynamic sections mountable onto the public scrolling page.',
    status: 'planned',
    permission: 'admin',
    order: 260,
    version: '0.1.0-plan',
  },
  {
    id: 'ext_webhooks',
    label: 'Webhooks & Automations',
    group: 'system',
    description: 'Signed outbound webhooks on contact submissions and content publishes.',
    status: 'planned',
    permission: 'super_admin',
    order: 270,
    version: '0.1.0-plan',
  },
];

export function getImplementedModules(): AdminModuleDef[] {
  return ADMIN_MODULES.filter((m) => m.status === 'implemented').sort(
    (a, b) => a.order - b.order || a.id.localeCompare(b.id),
  );
}

export function getPlannedExtensions(): AdminModuleDef[] {
  return ADMIN_MODULES.filter((m) => m.status === 'planned').sort(
    (a, b) => a.order - b.order || a.id.localeCompare(b.id),
  );
}

export function getModulesByGroup(
  status: AdminModuleStatus = 'implemented',
): Array<{ group: AdminModuleGroup; label: string; items: AdminModuleDef[] }> {
  return ADMIN_GROUP_ORDER.map((group) => ({
    group,
    label: ADMIN_GROUP_LABELS[group],
    items: ADMIN_MODULES.filter((m) => m.status === status && m.group === group).sort(
      (a, b) => a.order - b.order,
    ),
  })).filter((entry) => entry.items.length > 0);
}

export function findAdminModule(id: string): AdminModuleDef | undefined {
  return ADMIN_MODULES.find((m) => m.id === id);
}

export function isImplementedTab(id: string): id is ImplementedAdminTab {
  return ADMIN_MODULES.some((m) => m.id === id && m.status === 'implemented');
}
