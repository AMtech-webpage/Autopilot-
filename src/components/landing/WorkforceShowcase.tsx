import { useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import { AI_WORKFORCE_ROLES } from './LandingData';
import { Card, Heading, Text } from '@/src/components/ui';
import { cn } from '@/src/lib/cn';

export function WorkforceShowcase() {
  const [selectedId, setSelectedId] = useState(AI_WORKFORCE_ROLES[0].id);
  const selectedRole =
    AI_WORKFORCE_ROLES.find((role) => role.id === selectedId) ?? AI_WORKFORCE_ROLES[0];
  const SelectedIcon = selectedRole.icon;

  return (
    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* 8 Specialised Assistants Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
        {AI_WORKFORCE_ROLES.map((role) => {
          const Icon = role.icon;
          const isSelected = role.id === selectedRole.id;

          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setSelectedId(role.id)}
              className={cn(
                'group flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer',
                isSelected
                  ? 'border-accent/70 bg-elevated shadow-subtle'
                  : 'border-line bg-card hover:border-line-strong hover:-translate-y-0.5'
              )}
            >
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors',
                  isSelected
                    ? 'border-accent/50 bg-brand-gradient text-ink'
                    : 'border-line bg-canvas text-accent group-hover:border-accent/40'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-ink">{role.name}</p>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {role.specialty}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Assistant Profile Panel */}
      <Card padding="lg" variant="elevated" className="lg:col-span-5">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/40 bg-canvas text-accent">
              <SelectedIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <Heading as="h3" scale="card">
                {selectedRole.name}
              </Heading>
              <p className="text-xs text-ink-secondary">Assistant Role Overview</p>
            </div>
          </div>
          <SlidersHorizontal className="h-4 w-4 text-ink-muted" aria-hidden="true" />
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-ink-secondary">How It Helps</p>
            <Text size="sm" tone="primary" className="mt-1">
              {selectedRole.specialty}
            </Text>
          </div>

          <div>
            <p className="text-xs font-medium text-ink-secondary">Everyday Tasks</p>
            <ul className="mt-2.5 space-y-2">
              {selectedRole.capabilities.map((capability) => (
                <li key={capability} className="flex items-center gap-2.5 text-sm text-ink">
                  <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>{capability}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-line bg-canvas p-3.5">
            <p className="text-xs font-medium text-ink-secondary">
              Approval Setting
            </p>
            <p className="mt-1 text-xs font-medium text-accent-soft">
              {selectedRole.approvalDefault}
            </p>
          </div>

          <p className="text-xs leading-relaxed text-ink-muted">
            Turn on only the assistants you need and adjust how much independence each
            one has inside your workspace.
          </p>
        </div>
      </Card>
    </div>
  );
}
