import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { PublicPortfolioPayload, SkillData, ThemeId } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { SegmentedBar } from '../SegmentedBar';
import { OSSceneEngine, type SceneMotionConfig, type SceneNode } from '../OSSceneEngine';

interface SkillsEnvironmentProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  motionConfig: SceneMotionConfig;
}

export function SkillsEnvironment({ data, theme, motionConfig }: SkillsEnvironmentProps) {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.skills.map((s) => s.category)))],
    [data.skills],
  );
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(data.skills[0]?.id ?? null);

  const visibleSkills = useMemo(
    () => data.skills.filter((s) => activeCategory === 'All' || s.category === activeCategory),
    [data.skills, activeCategory],
  );

  const sceneNodes: SceneNode[] = useMemo(
    () =>
      visibleSkills.map((s) => ({
        id: `sk-${s.id}`,
        label: s.name,
        category: s.category,
        level: s.level,
        detail: s.description,
      })),
    [visibleSkills],
  );

  const selectedSkill: SkillData | null = useMemo(
    () => data.skills.find((s) => s.id === selectedSkillId) ?? visibleSkills[0] ?? null,
    [data.skills, selectedSkillId, visibleSkills],
  );

  const skillMonogram = (name: string) =>
    name.replace(/[^a-zA-Z0-9+]/g, '').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-4" data-testid="env-skills">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive 3D Technology Ecosystem */}
        <OSWindow
          title="SKILL_ECOSYSTEM"
          code="003"
          badge="3D WEBGL"
          className="lg:col-span-7 flex flex-col"
          animateEnter={motionConfig.enabled}
        >
          <div className="flex flex-col h-full" style={{ backgroundColor: 'var(--os-bg)' }}>
            <div className="flex flex-wrap items-center gap-1.5 border-b p-3" style={{ borderColor: 'var(--os-border)' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className="border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    borderColor: activeCategory === cat ? 'var(--os-accent)' : 'var(--os-border)',
                    backgroundColor: activeCategory === cat ? 'var(--os-accent-soft)' : 'transparent',
                    color: activeCategory === cat ? 'var(--os-accent)' : 'var(--os-text-muted)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {sceneNodes.length === 0 ? (
              <div className="flex h-[360px] items-center justify-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                No skills published in this category yet.
              </div>
            ) : (
              <OSSceneEngine
                mode="skills"
                nodes={sceneNodes}
                theme={theme}
                motion={motionConfig}
                selectedNodeId={selectedSkill ? `sk-${selectedSkill.id}` : null}
                heightClass="h-[360px] sm:h-[420px] w-full"
                title="Interactive 3D Skill Ecosystem"
                showHint
                onSelectNode={(n) => {
                  const id = Number(n.id.replace('sk-', ''));
                  if (Number.isFinite(id)) setSelectedSkillId(id);
                }}
              />
            )}
          </div>
        </OSWindow>

        {/* Inspector Window for Selected 3D Node */}
        <OSWindow
          title="NODE_INSPECTOR"
          code="DETAIL"
          className="lg:col-span-5 flex flex-col"
          animateEnter={motionConfig.enabled}
          delay={0.08}
        >
          {selectedSkill ? (
            <motion.div
              key={selectedSkill.id}
              initial={motionConfig.enabled ? { opacity: 0, x: 8 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24 }}
              className="p-6 flex flex-col justify-between h-full gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center border font-mono text-sm font-bold"
                    style={{
                      borderColor: 'var(--os-accent)',
                      backgroundColor: 'var(--os-accent-glow)',
                      color: 'var(--os-accent)',
                    }}
                  >
                    {skillMonogram(selectedSkill.name)}
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                    {selectedSkill.level}%
                  </span>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
                    {selectedSkill.category}
                  </div>
                  <h2 className="mt-1 font-mono text-2xl font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                    {selectedSkill.name}
                  </h2>
                </div>

                <SegmentedBar percent={selectedSkill.level} segments={24} highlighted />

                <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                  {selectedSkill.description || 'No description added for this technology yet.'}
                </p>
              </div>

              <div className="border-t pt-4 space-y-2" style={{ borderColor: 'var(--os-border)' }}>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
                  Related Ecosystem Nodes ({visibleSkills.filter((s) => s.category === selectedSkill.category && s.id !== selectedSkill.id).length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleSkills
                    .filter((s) => s.category === selectedSkill.category && s.id !== selectedSkill.id)
                    .map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => setSelectedSkillId(rel.id)}
                        className="border px-2.5 py-1 font-mono text-[10px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                        style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                      >
                        {rel.name}
                      </button>
                    ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="p-6 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Select any technology node in the 3D scene or matrix below to inspect details.
            </div>
          )}
        </OSWindow>
      </div>

      {/* Synchronized Segmented Skill Matrix */}
      <OSWindow
        title="PROFICIENCY_MATRIX"
        code="SKILLS.DAT"
        badge={`${visibleSkills.length} ITEMS`}
        animateEnter={motionConfig.enabled}
        delay={0.12}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleSkills.map((skill) => {
            const active = selectedSkill?.id === skill.id;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                className="p-4 text-left border-b sm:border-r transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--os-border)',
                  backgroundColor: active ? 'var(--os-accent-glow)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold truncate" style={{ color: active ? 'var(--os-accent)' : 'var(--os-text)' }}>
                    {skill.name}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-text-dim)' }}>
                    {skill.level}%
                  </span>
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase truncate" style={{ color: 'var(--os-text-dim)' }}>
                  {skill.category}
                </div>
                <div className="mt-3">
                  <SegmentedBar percent={skill.level} segments={18} highlighted={active} />
                </div>
              </button>
            );
          })}
        </div>
      </OSWindow>
    </div>
  );
}
