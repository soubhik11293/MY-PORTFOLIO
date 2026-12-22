import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  achievements,
  activityLog,
  education,
  profile,
  projects,
  research,
  skills,
  socialLinks,
  timeline,
  websiteSettings,
} from './schema.ts';

let seededOnce = false;
let seedingPromise: Promise<void> | null = null;

async function runSeedIfNeeded(): Promise<void> {
  if (seededOnce) return;

  const [{ count: settingsCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(websiteSettings);

  if (settingsCount === 0) {
    await db.insert(websiteSettings).values({
      siteTitle: 'SOUBHIK OS',
      siteSubtitle: 'Personal Digital Operating System',
      systemVersion: '1.0.0',
      defaultTheme: 'emerald',
      bootEnabled: true,
      bootTitle: 'SOUBHIK OS',
      bootSubtitle: 'PERSONAL OPERATING ENVIRONMENT',
      bootLines: [
        'Initializing system kernel...',
        'Loading personal profile...',
        'Connecting project archive...',
        'Loading technical modules...',
        'Initializing research environment...',
        'Synchronizing interface...',
      ],
      matrixBackground: true,
      enableAnimations: true,
      visibleSections: {
        profile: true,
        about: true,
        skills: true,
        projects: true,
        research: true,
        journey: true,
        achievements: true,
        contact: true,
        github: true,
        diagnostics: true,
      },
    });
  }

  const [{ count: profileCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(profile);

  if (profileCount === 0) {
    await db.insert(profile).values({
      fullName: 'Soubhik',
      handle: 'SOUBHIK',
      title: 'AI Research Engineer & Software Systems Builder',
      location: 'India',
      availabilityStatus: 'Open to Research & Engineering Collaboration',
      shortIntro:
        'Designing intelligent systems across medical imaging, deep learning, computer vision, and full-stack software engineering. All entries below are editable sample records managed through the private Control Center.',
      biography:
        'I build software environments and computational models at the intersection of artificial intelligence, scientific research, and interactive systems engineering. My interests span medical image segmentation, neural network architecture exploration, neuromorphic computing concepts, and resilient full-stack engineering.\n\nThis operating environment serves as both a living engineering notebook and a structured archive of projects, experiments, milestones, and technical credentials. Content, proficiency entries, and visibility settings are dynamically driven from a PostgreSQL database and can be updated anytime without modifying source code.',
      philosophy:
        'Build instruments that clarify complex ideas. Favor reproducible experiments, transparent data boundaries, and interfaces that respect the operator’s attention.',
      futureAmbitions:
        'Advance applied medical imaging pipelines, explore energy-efficient neuromorphic architectures, and ship dependable open-source research tooling.',
      technicalInterests: [
        'Medical Image Analysis',
        'Deep Learning',
        'Computer Vision',
        'Neuromorphic Computing',
        'Full-Stack Systems',
        'Human-Computer Interaction',
      ],
      currentLearningAreas: [
        '3D Volumetric Segmentation',
        'Spiking Neural Networks',
        'Distributed Inference Pipelines',
      ],
      photoUrl: '/src/assets/images/profile_portrait_1797862805221.jpg',
      contactEmail: 'contact@soubhikos.local',
      githubUsername: '',
    });
  }

  const [{ count: socialCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(socialLinks);

  if (socialCount === 0) {
    await db.insert(socialLinks).values([
      {
        label: 'GitHub',
        platform: 'github',
        url: 'https://github.com',
        sortOrder: 1,
        isPublished: true,
      },
      {
        label: 'LinkedIn',
        platform: 'linkedin',
        url: 'https://linkedin.com',
        sortOrder: 2,
        isPublished: true,
      },
      {
        label: 'Research Profile',
        platform: 'scholar',
        url: 'https://scholar.google.com',
        sortOrder: 3,
        isPublished: true,
      },
    ]);
  }

  const [{ count: skillsCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(skills);

  if (skillsCount === 0) {
    await db.insert(skills).values([
      // Programming
      { name: 'Python', category: 'Programming', level: 85, levelLabel: 'Editable sample entry', description: 'Primary language for scientific computing, ML prototyping, and automation.', sortOrder: 1, isPublished: true },
      { name: 'C', category: 'Programming', level: 70, levelLabel: 'Editable sample entry', description: 'Systems foundations, memory layout, and algorithmic problem solving.', sortOrder: 2, isPublished: true },
      { name: 'C++', category: 'Programming', level: 72, levelLabel: 'Editable sample entry', description: 'Performance-oriented data structures and numerical kernels.', sortOrder: 3, isPublished: true },
      { name: 'JavaScript', category: 'Programming', level: 80, levelLabel: 'Editable sample entry', description: 'Interactive browser runtimes and asynchronous tooling.', sortOrder: 4, isPublished: true },
      { name: 'TypeScript', category: 'Programming', level: 78, levelLabel: 'Editable sample entry', description: 'Type-safe full-stack web architectures and API contracts.', sortOrder: 5, isPublished: true },
      // Artificial Intelligence
      { name: 'Machine Learning', category: 'Artificial Intelligence', level: 82, levelLabel: 'Editable sample entry', description: 'Supervised learning, feature representation, and model evaluation.', sortOrder: 6, isPublished: true },
      { name: 'Deep Learning', category: 'Artificial Intelligence', level: 80, levelLabel: 'Editable sample entry', description: 'Convolutional and attention-based neural architectures.', sortOrder: 7, isPublished: true },
      { name: 'Neural Networks', category: 'Artificial Intelligence', level: 78, levelLabel: 'Editable sample entry', description: 'Optimization dynamics, regularization, and representation learning.', sortOrder: 8, isPublished: true },
      { name: 'Computer Vision', category: 'Artificial Intelligence', level: 76, levelLabel: 'Editable sample entry', description: 'Detection, classification, and spatial feature extraction.', sortOrder: 9, isPublished: true },
      { name: 'Natural Language Processing', category: 'Artificial Intelligence', level: 68, levelLabel: 'Editable sample entry', description: 'Text representation, sequence modeling, and retrieval pipelines.', sortOrder: 10, isPublished: true },
      // Web Development
      { name: 'HTML', category: 'Web Development', level: 88, levelLabel: 'Editable sample entry', description: 'Semantic accessible document architecture.', sortOrder: 11, isPublished: true },
      { name: 'CSS', category: 'Web Development', level: 82, levelLabel: 'Editable sample entry', description: 'Responsive grid layouts, custom tokens, and motion.', sortOrder: 12, isPublished: true },
      { name: 'React', category: 'Web Development', level: 84, levelLabel: 'Editable sample entry', description: 'Component state architecture and interactive interfaces.', sortOrder: 13, isPublished: true },
      { name: 'Next.js', category: 'Web Development', level: 72, levelLabel: 'Editable sample entry', description: 'Hybrid rendering, routing, and full-stack TypeScript workflows.', sortOrder: 14, isPublished: true },
      { name: 'Backend Development', category: 'Web Development', level: 75, levelLabel: 'Editable sample entry', description: 'REST APIs, relational PostgreSQL schemas, and auth middleware.', sortOrder: 15, isPublished: true },
      // Research & Technologies
      { name: 'Medical Imaging', category: 'Research and Technologies', level: 76, levelLabel: 'Editable sample entry', description: 'Volumetric MRI/CT preprocessing and visualization.', sortOrder: 16, isPublished: true },
      { name: 'Image Segmentation', category: 'Research and Technologies', level: 78, levelLabel: 'Editable sample entry', description: 'Pixel-level and voxel-level boundary delineation experiments.', sortOrder: 17, isPublished: true },
      { name: 'Neuromorphic Computing', category: 'Research and Technologies', level: 62, levelLabel: 'Editable sample entry', description: 'Event-driven computation and biologically inspired models.', sortOrder: 18, isPublished: true },
      { name: 'Research Methodology', category: 'Research and Technologies', level: 75, levelLabel: 'Editable sample entry', description: 'Literature review, controlled ablation, and technical writing.', sortOrder: 19, isPublished: true },
      // Tools
      { name: 'Git', category: 'Tools', level: 82, levelLabel: 'Editable sample entry', description: 'Version control workflows and branching hygiene.', sortOrder: 20, isPublished: true },
      { name: 'GitHub', category: 'Tools', level: 80, levelLabel: 'Editable sample entry', description: 'Collaborative code review, issues, and open-source archiving.', sortOrder: 21, isPublished: true },
      { name: 'Google Colab', category: 'Tools', level: 84, levelLabel: 'Editable sample entry', description: 'Rapid cloud notebook experimentation and GPU prototyping.', sortOrder: 22, isPublished: true },
      { name: 'MATLAB', category: 'Tools', level: 65, levelLabel: 'Editable sample entry', description: 'Signal processing and matrix simulation coursework.', sortOrder: 23, isPublished: true },
      { name: 'VS Code', category: 'Tools', level: 88, levelLabel: 'Editable sample entry', description: 'Daily development environment and debugging workflow.', sortOrder: 24, isPublished: true },
    ]);
  }

  const [{ count: projectsCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(projects);

  if (projectsCount === 0) {
    await db.insert(projects).values([
      {
        code: 'PRJ-001',
        name: 'AI-Based Medical Image Segmentation',
        category: 'Artificial Intelligence',
        summary: 'Sample project entry exploring encoder-decoder neural architectures for delineating regions of interest in axial MRI slices.',
        description:
          'This sample archive entry documents a modular medical image segmentation workflow. The pipeline standardizes volumetric slice normalization, region-of-interest cropping, contour overlay rendering, and qualitative comparison views.\n\nNo fabricated clinical accuracy metrics are claimed here.',
        techStack: ['Python', 'Deep Learning', 'Computer Vision', 'Medical Imaging'],
        imageUrl: '/src/assets/images/project_brain_mri_1797862802951.jpg',
        videoUrl: '',
        repoUrl: 'https://github.com',
        liveUrl: '',
        status: 'Research Prototype',
        featured: true,
        isPublished: true,
        createdDate: '2026-02',
        sortOrder: 1,
      },
      {
        code: 'PRJ-002',
        name: 'Neuromorphic Architecture Sandbox',
        category: 'Research',
        summary: 'Conceptual simulation environment investigating event-driven spiking dynamics and sparse activation patterns.',
        description:
          'An exploratory project slot focused on neuromorphic computing concepts, comparing sparse spike encoding against dense frame-based processing pipelines.',
        techStack: ['Python', 'C++', 'Neural Networks', 'Neuromorphic Computing'],
        imageUrl: '/src/assets/images/project_neuromorphic_chip_1797862806525.jpg',
        videoUrl: '',
        repoUrl: 'https://github.com',
        liveUrl: '',
        status: 'In Development',
        featured: true,
        isPublished: true,
        createdDate: '2026-04',
        sortOrder: 2,
      },
      {
        code: 'PRJ-003',
        name: 'Computer Vision Inspection Node',
        category: 'Machine Learning',
        summary: 'Modular optical inference workbench designed for structured visual preprocessing and real-time annotation overlays.',
        description:
          'Structured sample entry demonstrating how optical input feeds, preprocessing stages, and model output visualization can be combined into a clean engineering module.',
        techStack: ['Python', 'Computer Vision', 'React', 'TypeScript'],
        imageUrl: '/src/assets/images/project_vision_node_1797862808709.jpg',
        videoUrl: '',
        repoUrl: 'https://github.com',
        liveUrl: '',
        status: 'Sample Entry',
        featured: false,
        isPublished: true,
        createdDate: '2026-06',
        sortOrder: 3,
      },
      {
        code: 'PRJ-004',
        name: 'Intelligent Automation System',
        category: 'Software Engineering',
        summary: 'Task orchestration and telemetry workbench template combining structured PostgreSQL persistence with a command-line UI.',
        description:
          'A software engineering architecture entry modeling clean API boundaries, relational schema persistence, input validation, and modular frontend state.',
        techStack: ['TypeScript', 'React', 'PostgreSQL', 'Backend Development'],
        imageUrl: '/src/assets/images/project_automation_console_1797862805905.jpg',
        videoUrl: '',
        repoUrl: 'https://github.com',
        liveUrl: '',
        status: 'Active Build',
        featured: true,
        isPublished: true,
        createdDate: '2026-08',
        sortOrder: 4,
      },
    ]);
  }

  const [{ count: researchCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(research);

  if (researchCount === 0) {
    await db.insert(research).values([
      {
        code: 'RES-101',
        title: 'Brain Tumor Segmentation Literature & Pipeline Study',
        category: 'Brain Tumor Segmentation',
        status: 'Literature Review (Sample)',
        summary: 'Structured reading log covering encoder-decoder architectures, boundary-aware losses, and preprocessing conventions for volumetric brain MRI.',
        technicalNotes: 'Key questions to track:\n- Multi-modal MRI alignment and intensity normalization\n- Class imbalance handling in 2D vs. 3D slice batches\n- Qualitative failure-mode review with overlay masks\n\nNote: This is an editable template note — no completed publication or experimental results are claimed.',
        documentUrl: '',
        publicationUrl: '',
        progress: 35,
        keywords: ['Medical Image Analysis', 'Image Segmentation', 'Deep Learning'],
        isPublished: true,
      },
      {
        code: 'RES-102',
        title: 'Neuromorphic & Event-Driven Computing Foundations',
        category: 'Neuromorphic Computing',
        status: 'Exploratory Notes (Sample)',
        summary: 'Reading notes comparing conventional synchronous tensor workloads with sparse spike-driven computation models.',
        technicalNotes: 'Investigation areas:\n- Leaky integrate-and-fire neuron abstractions\n- Temporal coding vs. rate coding trade-offs\n- Hardware energy envelopes for edge inference\n\nNote: Replace with verified findings, PDF briefs, and links through the admin panel.',
        documentUrl: '',
        publicationUrl: '',
        progress: 20,
        keywords: ['Neuromorphic Computing', 'Neural Networks', 'Artificial Intelligence'],
        isPublished: true,
      },
      {
        code: 'RES-103',
        title: 'Robust Feature Extraction in Low-Contrast Vision Tasks',
        category: 'Computer Vision',
        status: 'Planned Experiment (Sample)',
        summary: 'Experimental design outline examining preprocessing filters and augmentation strategies on subtle visual boundaries.',
        technicalNotes: 'Planned evaluation checklist:\n- Define baseline dataset split and deterministic seeds\n- Compare contrast-normalized vs. raw input pipelines\n- Document limitations and edge-case examples honestly',
        documentUrl: '',
        publicationUrl: '',
        progress: 15,
        keywords: ['Computer Vision', 'Machine Learning'],
        isPublished: true,
      },
    ]);
  }

  const [{ count: eduCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(education);

  if (eduCount === 0) {
    await db.insert(education).values([
      {
        institution: 'Academic Institution (Editable Sample)',
        degree: 'Bachelor of Technology / Undergraduate Studies',
        field: 'Computer Science / Engineering',
        period: 'Present',
        location: 'India',
        description: 'Update this entry in the private Control Center with your actual institution name, coursework, grades, and research focus.',
        sortOrder: 1,
        isPublished: true,
      },
    ]);
  }

  const [{ count: timelineCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(timeline);

  if (timelineCount === 0) {
    await db.insert(timeline).values([
      {
        dateLabel: '2026',
        title: 'Launched SOUBHIK OS Personal Environment',
        kind: 'System Milestone',
        summary: 'Deployed a custom PostgreSQL-backed operating system portfolio with private content management.',
        details: 'Architected the public explorer shell, interactive terminal, and 3D neural visualizations.',
        sortOrder: 1,
        isPublished: true,
      },
      {
        dateLabel: '2025',
        title: 'Medical Imaging & Segmentation Exploration',
        kind: 'Research Milestone',
        summary: 'Initiated structured study of volumetric medical image preprocessing and deep learning segmentation.',
        details: 'Editable sample entry — customize with your real milestones, workshops, and project releases.',
        sortOrder: 2,
        isPublished: true,
      },
      {
        dateLabel: '2024',
        title: 'Core Systems & Full-Stack Foundations',
        kind: 'Learning Activity',
        summary: 'Built strong programming fundamentals across Python, C/C++, TypeScript, and web architecture.',
        details: 'Editable sample entry documenting foundational engineering practice.',
        sortOrder: 3,
        isPublished: true,
      },
    ]);
  }

  const [{ count: achCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(achievements);

  if (achCount === 0) {
    await db.insert(achievements).values([
      {
        title: 'Sample Credential Placeholder — Add Verified Certificate',
        issuer: 'Editable via Administrator Control Center',
        kind: 'Certification',
        dateLabel: '2026',
        credentialId: 'SAMPLE-001',
        description: 'Upload your real certificate PDF or image and credential verification link inside /admin. No fabricated awards are included.',
        documentUrl: '',
        verifyUrl: '',
        isPublished: true,
        sortOrder: 1,
      },
    ]);
  }

  const [{ count: actCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(activityLog);

  if (actCount === 0) {
    // Seed 90 days of deterministic manually-managed template activity clearly marked 'manual'
    const today = new Date();
    const rows: Array<{ activityDate: string; count: number; source: string; note: string }> = [];
    for (let i = 89; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const pattern = (i * 7 + d.getDay() * 3) % 11;
      const count = pattern < 3 ? 0 : pattern < 6 ? 1 : pattern < 9 ? 2 : 3;
      rows.push({
        activityDate: iso,
        count,
        source: 'manual',
        note: 'Manually managed sample activity entry',
      });
    }
    await db.insert(activityLog).values(rows).onConflictDoNothing();
  }

  seededOnce = true;
}

export async function ensureSeeded(): Promise<void> {
  if (seededOnce) return;
  if (!seedingPromise) {
    seedingPromise = runSeedIfNeeded().finally(() => {
      seedingPromise = null;
    });
  }
  await seedingPromise;
}
