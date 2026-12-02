import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from './LandingData';
import { Heading, Text } from '@/src/components/ui';
import { cn } from '@/src/lib/cn';

export function FaqSection() {
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? '' : id));
  };

  return (
    <section id="faq" className="border-b border-line bg-surface">
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <p className="text-sm font-medium text-accent">FAQ</p>
            <Heading as="h2" scale="section">
              Frequently asked questions
            </Heading>
            <Text size="sm" tone="secondary">
              Straightforward answers about how AUTOPILOT AI works, who it helps, and how
              you stay in control of your tools and data.
            </Text>
          </div>

          <div className="divide-y divide-line rounded-xl border border-line bg-card lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-elevated cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-ink">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-ink-secondary transition-transform duration-200',
                        isOpen && 'rotate-180 text-accent'
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen ? (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-ink-secondary">
                      {item.answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
