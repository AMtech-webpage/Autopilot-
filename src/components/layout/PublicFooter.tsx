import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { Button, Modal } from '@/src/components/ui';
import { BRAND } from '@/src/constants/brand';
import { ROUTES } from '@/src/constants/routes';

type FooterInfoModal = 'privacy' | 'terms' | 'contact' | null;

const MODAL_CONTENT: Record<
  Exclude<FooterInfoModal, null>,
  { title: string; description: string; body: string }
> = {
  privacy: {
    title: 'Privacy Policy',
    description: 'How AUTOPILOT AI respects your data and connected accounts.',
    body: 'Your workspace records stay private to your account and invited team members. AUTOPILOT AI only connects to the tools and folders you choose to authorise, and you can disconnect them at any time.',
  },
  terms: {
    title: 'Terms of Service',
    description: 'Your ownership and control over workspace automations.',
    body: 'You retain full ownership of your messages, files, client records, and workflows. Automations only run within the boundaries and approval rules you set in your workspace.',
  },
  contact: {
    title: 'Contact AUTOPILOT AI',
    description: 'Questions about plans, team setup, or custom integrations.',
    body: 'Have questions about getting started or planning an Enterprise workspace? Create a free account to begin setup or explore the platform overview.',
  },
};

export function PublicFooter() {
  const [activeModal, setActiveModal] = useState<FooterInfoModal>(null);

  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <BrandMark to={ROUTES.HOME} />
            <p className="text-sm text-ink-secondary leading-relaxed max-w-sm">
              {BRAND.tagline} Manage clients, automate everyday tasks, and coordinate
              specialised AI assistants from one central workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8 text-sm">
            <div className="space-y-3">
              <p className="font-semibold text-ink">Product</p>
              <ul className="space-y-2.5 text-ink-secondary">
                <li>
                  <a href="#features" className="hover:text-ink transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#solutions" className="hover:text-ink transition-colors">
                    Solutions
                  </a>
                </li>
                <li>
                  <a href="#integrations" className="hover:text-ink transition-colors">
                    Integrations
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-ink transition-colors">
                    Pricing
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-ink">Account</p>
              <ul className="space-y-2.5 text-ink-secondary">
                <li>
                  <Link to={ROUTES.SIGNUP} className="hover:text-ink transition-colors">
                    Get Started Free
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.LOGIN} className="hover:text-ink transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.DASHBOARD} className="hover:text-ink transition-colors">
                    Open Dashboard
                  </Link>
                </li>
                <li>
                  <a href="#faq" className="hover:text-ink transition-colors">
                    Documentation &amp; FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-ink">Company</p>
              <ul className="space-y-2.5 text-ink-secondary">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('privacy')}
                    className="hover:text-ink transition-colors cursor-pointer text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('terms')}
                    className="hover:text-ink transition-colors cursor-pointer text-left"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('contact')}
                    className="hover:text-ink transition-colors cursor-pointer text-left"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {BRAND.copyrightYear} {BRAND.name}. All rights reserved.
          </p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>

      <Modal
        open={activeModal !== null}
        onClose={() => setActiveModal(null)}
        title={activeModal ? MODAL_CONTENT[activeModal].title : ''}
        description={activeModal ? MODAL_CONTENT[activeModal].description : undefined}
        size="sm"
        footer={
          <Button variant="primary" size="sm" onClick={() => setActiveModal(null)}>
            Close
          </Button>
        }
      >
        {activeModal ? (
          <p className="text-sm leading-relaxed text-ink-secondary">
            {MODAL_CONTENT[activeModal].body}
          </p>
        ) : null}
      </Modal>
    </footer>
  );
}
