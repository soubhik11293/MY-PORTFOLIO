import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../types/portfolio';

export interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'error' | 'accent' | 'muted';
  text: string;
  action?: {
    label: string;
    module?: ModuleId;
    projectId?: number;
    command?: string;
    url?: string;
  };
}

export interface TerminalResult {
  lines: TerminalLine[];
  clear?: boolean;
  openModule?: ModuleId;
  openProjectId?: number;
  switchTheme?: ThemeId;
  triggerMatrixPulse?: boolean;
}

export const PUBLIC_COMMANDS = [
  'help',
  'about',
  'profile',
  'skills',
  'projects',
  'research',
  'education',
  'journey',
  'achievements',
  'contact',
  'system',
  'github',
  'theme',
  'open',
  'clear',
] as const;

let lineCounter = 0;
function makeLine(
  kind: TerminalLine['kind'],
  text: string,
  action?: TerminalLine['action'],
): TerminalLine {
  lineCounter += 1;
  return { id: `tl-${lineCounter}-${Date.now()}`, kind, text, action };
}

export function getAutocompleteSuggestions(input: string): string[] {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return [...PUBLIC_COMMANDS];

  if (normalized.startsWith('open ')) {
    const partial = normalized.slice(5).trim();
    const targets: ModuleId[] = [
      'home',
      'profile',
      'about',
      'skills',
      'projects',
      'research',
      'journey',
      'achievements',
      'contact',
      'system',
    ];
    return targets
      .filter((t) => t.startsWith(partial))
      .map((t) => `open ${t}`);
  }

  if (normalized.startsWith('theme ')) {
    const partial = normalized.slice(6).trim();
    return (['emerald', 'amber', 'monochrome'] as ThemeId[])
      .filter((t) => t.startsWith(partial))
      .map((t) => `theme ${t}`);
  }

  return PUBLIC_COMMANDS.filter((cmd) => cmd.startsWith(normalized));
}

export function executeTerminalCommand(
  rawInput: string,
  data: PublicPortfolioPayload,
): TerminalResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [] };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').toLowerCase();

  if (cmd === 'clear' || cmd === 'cls') {
    return { lines: [], clear: true };
  }

  if (cmd === 'help' || cmd === '?') {
    return {
      lines: [
        makeLine('accent', 'Available safe portfolio commands:'),
        makeLine('output', '  profile       Display personal identity summary'),
        makeLine('output', '  about         Show engineering biography and focus areas'),
        makeLine('output', '  skills        List technical skill categories from database'),
        makeLine('output', '  projects      Browse published project archive'),
        makeLine('output', '  research      Inspect active research topics and notes'),
        makeLine('output', '  education     View academic background entries'),
        makeLine('output', '  journey       Show chronological milestone log'),
        makeLine('output', '  achievements  List verified credentials and awards'),
        makeLine('output', '  contact       View contact channels and open form'),
        makeLine('output', '  system        Open system diagnostics, display controls & 3D core'),
        makeLine('output', '  github        Show activity log status and repository links'),
        makeLine('output', '  open <module> Navigate to profile, about, skills, projects, research, journey, achievements, contact, system'),
        makeLine('output', '  theme <name>  Switch interface palette: emerald | amber | monochrome'),
        makeLine('output', '  clear         Clear terminal output buffer'),
      ],
    };
  }

  if (cmd === 'profile' || cmd === 'whoami') {
    const p = data.profile;
    if (!p) return { lines: [makeLine('muted', 'No public profile record available.')] };
    return {
      lines: [
        makeLine('accent', `${p.fullName} — ${p.title}`),
        makeLine('output', `Location:     ${p.location}`),
        makeLine('output', `Availability: ${p.availabilityStatus}`),
        makeLine('output', p.shortIntro),
        makeLine('muted', 'Action:', { label: 'Open PROFILE.SYS', module: 'profile' }),
      ],
    };
  }

  if (cmd === 'about') {
    const p = data.profile;
    if (!p) return { lines: [makeLine('muted', 'No biography record available.')] };
    return {
      lines: [
        makeLine('accent', 'Personal & Engineering Biography'),
        makeLine('output', p.biography.slice(0, 320) + (p.biography.length > 320 ? '…' : '')),
        ...(p.technicalInterests.length > 0
          ? [makeLine('muted', `Focus areas: ${p.technicalInterests.join(' · ')}`)]
          : []),
        makeLine('muted', 'Action:', { label: 'Open ABOUT.ME', module: 'about' }),
      ],
    };
  }

  if (cmd === 'skills') {
    if (data.skills.length === 0) {
      return { lines: [makeLine('muted', 'No published skills found in the archive.')] };
    }
    const grouped = new Map<string, string[]>();
    for (const s of data.skills) {
      const list = grouped.get(s.category) ?? [];
      list.push(s.name);
      grouped.set(s.category, list);
    }
    const lines: TerminalLine[] = [makeLine('accent', `Loaded ${data.skills.length} published skills:`)];
    for (const [cat, items] of grouped.entries()) {
      lines.push(makeLine('output', `  ${cat}: ${items.join(', ')}`));
    }
    lines.push(makeLine('muted', 'View skill matrix and 3D neural map:', { label: 'Open SKILLS.DAT', module: 'skills' }));
    return { lines };
  }

  if (cmd === 'projects') {
    if (data.projects.length === 0) {
      return { lines: [makeLine('muted', 'No published projects found in the archive.')] };
    }
    const lines: TerminalLine[] = [
      makeLine('accent', `Loading project archive (${data.projects.length} entries)...`),
    ];
    data.projects.forEach((proj, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      lines.push(
        makeLine('output', `[${num}] ${proj.name} — ${proj.category} (${proj.status})`, {
          label: 'Inspect',
          projectId: proj.id,
        }),
      );
    });
    lines.push(makeLine('muted', 'Select an entry above or:', { label: 'Open PROJECTS.EXE', module: 'projects' }));
    return { lines };
  }

  if (cmd === 'research') {
    if (data.research.length === 0) {
      return { lines: [makeLine('muted', 'No published research entries found.')] };
    }
    const lines: TerminalLine[] = [makeLine('accent', `Research environment (${data.research.length} topics):`)];
    data.research.forEach((r, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      lines.push(makeLine('output', `[${num}] ${r.title} — ${r.status}`));
    });
    lines.push(makeLine('muted', 'Explore notes and documentation:', { label: 'Open RESEARCH.LAB', module: 'research' }));
    return { lines };
  }

  if (cmd === 'education') {
    if (data.education.length === 0) {
      return { lines: [makeLine('muted', 'No education records published yet.')] };
    }
    const lines: TerminalLine[] = [makeLine('accent', 'Academic Background:')];
    data.education.forEach((ed) => {
      lines.push(makeLine('output', `  ${ed.period} | ${ed.degree} — ${ed.institution}`));
    });
    lines.push(makeLine('muted', 'See full timeline:', { label: 'Open JOURNEY.LOG', module: 'journey' }));
    return { lines };
  }

  if (cmd === 'journey' || cmd === 'timeline') {
    if (data.timeline.length === 0) {
      return { lines: [makeLine('muted', 'No timeline milestones published yet.')] };
    }
    const lines: TerminalLine[] = [makeLine('accent', 'Chronological Milestone Log:')];
    data.timeline.forEach((t) => {
      lines.push(makeLine('output', `  ${t.dateLabel} | ${t.title} (${t.kind})`));
    });
    lines.push(makeLine('muted', 'Full log:', { label: 'Open JOURNEY.LOG', module: 'journey' }));
    return { lines };
  }

  if (cmd === 'achievements' || cmd === 'certs') {
    if (data.achievements.length === 0) {
      return { lines: [makeLine('muted', 'No published achievements or credentials yet.')] };
    }
    const lines: TerminalLine[] = [makeLine('accent', 'Digital Credentials Archive:')];
    data.achievements.forEach((a) => {
      lines.push(makeLine('output', `  ${a.dateLabel} | ${a.title} — ${a.issuer}`));
    });
    lines.push(makeLine('muted', 'Inspect credentials:', { label: 'Open ACHIEVEMENTS.DB', module: 'achievements' }));
    return { lines };
  }

  if (cmd === 'contact') {
    const email = data.profile?.contactEmail || 'Configured via contact form';
    const lines: TerminalLine[] = [
      makeLine('accent', 'Communication Channels:'),
      makeLine('output', `  Email: ${email}`),
    ];
    for (const s of data.socialLinks) {
      lines.push(makeLine('output', `  ${s.label}: ${s.url}`, { label: 'Visit', url: s.url }));
    }
    lines.push(makeLine('muted', 'Send an encrypted message:', { label: 'Open CONTACT.SYS', module: 'contact' }));
    return { lines };
  }

  if (cmd === 'github') {
    const g = data.githubLive;
    const lines: TerminalLine[] = [
      makeLine('accent', `GitHub Activity — ${g.sourceLabel}`),
      makeLine('output', `  Tracked entries in database: ${data.activityLog.length}`),
    ];
    if (g.username) {
      const url = `https://github.com/${encodeURIComponent(g.username)}`;
      lines.push(makeLine('output', `  Profile: ${url}`, { label: 'Open GitHub', url }));
    }
    if (g.repos.length > 0) {
      g.repos.slice(0, 4).forEach((r) => {
        lines.push(makeLine('output', `  ${r.name} (${r.language || 'n/a'}) — ${r.description}`));
      });
    }
    return { lines };
  }

  if (cmd === 'theme') {
    if (arg === 'emerald' || arg === 'amber' || arg === 'monochrome') {
      return {
        lines: [makeLine('accent', `Switched terminal palette to "${arg}".`)],
        switchTheme: arg,
      };
    }
    return {
      lines: [makeLine('error', 'Usage: theme <emerald | amber | monochrome>')],
    };
  }

  if (cmd === 'open') {
    const map: Record<string, ModuleId> = {
      home: 'home',
      overview: 'home',
      profile: 'profile',
      'profile.sys': 'profile',
      about: 'about',
      'about.me': 'about',
      skills: 'skills',
      'skills.dat': 'skills',
      projects: 'projects',
      'projects.exe': 'projects',
      research: 'research',
      'research.lab': 'research',
      journey: 'journey',
      timeline: 'journey',
      'journey.log': 'journey',
      achievements: 'achievements',
      certs: 'achievements',
      'achievements.db': 'achievements',
      contact: 'contact',
      'contact.sys': 'contact',
      system: 'system',
      'system.core': 'system',
    };
    const target = map[arg];
    if (target) {
      return {
        lines: [makeLine('accent', `Opening module: ${target.toUpperCase()}...`)],
        openModule: target,
      };
    }
    return {
      lines: [
        makeLine(
          'error',
          `Unknown module "${arg || '(empty)'}". Try: open projects, open skills, open research, open contact`,
        ),
      ],
    };
  }

  // Harmless digital easter eggs (no private or admin info exposed)
  if (cmd === 'sudo') {
    return {
      lines: [
        makeLine('muted', 'This is a safe read-only visitor shell. No privileged commands exist here.'),
      ],
    };
  }

  if (cmd === 'matrix') {
    return {
      lines: [makeLine('accent', 'Signal pulse emitted across background grid.')],
      triggerMatrixPulse: true,
    };
  }

  if (cmd === 'coffee') {
    return {
      lines: [
        makeLine('accent', 'System note: Good research starts with clean data, clear hypotheses, and dark coffee.'),
      ],
    };
  }

  if (cmd === 'system') {
    return {
      lines: [makeLine('accent', 'Opening SYSTEM core environment...')],
      openModule: 'system',
    };
  }

  if (cmd === 'uname' || cmd === 'version') {
    return {
      lines: [
        makeLine(
          'output',
          `${data.settings.siteTitle} v${data.settings.systemVersion} — Public Explorer Shell (safe sandbox)`,
        ),
      ],
    };
  }

  return {
    lines: [
      makeLine(
        'error',
        `Command not recognized: "${cmd}". Type "help" to list supported portfolio commands.`,
      ),
    ],
  };
}
