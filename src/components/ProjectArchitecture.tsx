import { useState } from 'react';
import type { ProjectData } from '../types/portfolio';

interface ProjectArchitectureProps {
  project: ProjectData;
  compact?: boolean;
}

interface ArchLayer {
  id: string;
  title: string;
  items: string[];
  note: string;
}

function deriveLayers(project: ProjectData): ArchLayer[] {
  const stack = project.techStack.filter(Boolean);
  const third = Math.max(1, Math.ceil(stack.length / 3));
  const inputItems = stack.slice(0, third);
  const coreItems = stack.slice(third, third * 2);
  const outItems = stack.slice(third * 2);

  const isAi = /ai|intelligence|machine|vision|research|neural/i.test(project.category);

  return [
    {
      id: 'input',
      title: isAi ? 'Data & Input' : 'Client & Input',
      items: inputItems.length > 0 ? inputItems : [project.category],
      note: isAi
        ? 'Preprocessing, data ingestion, and tensor formatting stage.'
        : 'User input capture, validation, and state initialization.',
    },
    {
      id: 'core',
      title: isAi ? 'Model / Engine' : 'Core Logic',
      items: coreItems.length > 0 ? coreItems : [stack[0] || 'Core Module'],
      note: isAi
        ? 'Primary inference, feature extraction, or computational core.'
        : 'Primary application processing, routing, and domain services.',
    },
    {
      id: 'output',
      title: isAi ? 'Evaluation & UI' : 'Interface & Output',
      items: outItems.length > 0 ? outItems : [project.status || 'Delivery'],
      note: isAi
        ? 'Visualization, metric reporting, and interactive inspection.'
        : 'Rendered interface, API response, and persistent storage.',
    },
  ];
}

export function ProjectArchitecture({ project, compact = false }: ProjectArchitectureProps) {
  const layers = deriveLayers(project);
  const [activeLayerId, setActiveLayerId] = useState<string>(layers[1].id);
  const activeLayer = layers.find((l) => l.id === activeLayerId) ?? layers[1];

  return (
    <div
      className={`flex flex-col justify-between gap-4 ${compact ? 'p-4' : 'p-5 sm:p-6'} h-full`}
      style={{ backgroundColor: '#050807' }}
      data-testid={`project-arch-${project.id}`}
    >
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.06em]" style={{ color: 'var(--os-text-dim)' }}>
        <span>System flow</span>
        <span>{project.code}</span>
      </div>

      {/* Connected 3-layer interactive architecture diagram */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch relative">
        {layers.map((layer, idx) => {
          const isActive = activeLayerId === layer.id;
          return (
            <button
              key={layer.id}
              type="button"
              onMouseEnter={() => setActiveLayerId(layer.id)}
              onFocus={() => setActiveLayerId(layer.id)}
              onClick={(e) => {
                e.stopPropagation();
                setActiveLayerId(layer.id);
              }}
              className="relative flex flex-col justify-between gap-3 border p-3.5 text-left transition-colors duration-200 cursor-pointer"
              style={{
                borderColor: isActive ? 'var(--os-accent)' : 'var(--os-border-strong)',
                backgroundColor: isActive ? 'rgba(var(--os-accent-rgb), 0.08)' : 'rgba(7, 11, 9, 0.9)',
              }}
            >
              <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                <span style={{ color: isActive ? 'var(--os-accent)' : 'var(--os-text-dim)' }}>
                  {layer.title}
                </span>
                {idx < layers.length - 1 && (
                  <span aria-hidden="true" className="hidden sm:inline" style={{ color: 'var(--os-accent)' }}>
                    →
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-x-2 gap-y-1 font-mono text-[11px]" style={{ color: 'var(--os-text)' }}>
                {layer.items.map((item) => (
                  <span key={item} className="truncate max-w-full">
                    {item}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active layer technical explanation */}
      <div
        className="border-t pt-3 font-mono text-[11px] leading-relaxed flex flex-wrap items-baseline gap-x-2 gap-y-1"
        style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
      >
        <span style={{ color: 'var(--os-accent)' }}>{activeLayer.title}:</span>
        <span>{activeLayer.note}</span>
      </div>
    </div>
  );
}
