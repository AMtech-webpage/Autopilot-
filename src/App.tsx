import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/src/constants/routes';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { GoogleWorkspaceProvider } from '@/src/contexts/GoogleWorkspaceContext';
import { NavigationProvider } from '@/src/contexts/NavigationContext';
import { AuthLayout } from '@/src/layouts/AuthLayout';
import { DashboardLayout } from '@/src/layouts/DashboardLayout';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { LandingPage } from '@/src/pages/LandingPage';
import { NotFoundPage } from '@/src/pages/NotFoundPage';
import { ForgotPasswordPage } from '@/src/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/src/pages/auth/LoginPage';
import { OnboardingPage } from '@/src/pages/auth/OnboardingPage';
import { SignupPage } from '@/src/pages/auth/SignupPage';
import { AnalyticsPage } from '@/src/pages/dashboard/AnalyticsPage';
import { AutomationsPage } from '@/src/pages/dashboard/AutomationsPage';
import { BillingPage } from '@/src/pages/dashboard/BillingPage';
import { ClientsPage } from '@/src/pages/dashboard/ClientsPage';
import { DashboardOverviewPage } from '@/src/pages/dashboard/DashboardOverviewPage';
import { FilesPage } from '@/src/pages/dashboard/FilesPage';
import { HelpPage } from '@/src/pages/dashboard/HelpPage';
import { InboxPage } from '@/src/pages/dashboard/InboxPage';
import { InsightsPage } from '@/src/pages/dashboard/InsightsPage';
import { IntegrationsPage } from '@/src/pages/dashboard/IntegrationsPage';
import { LabPage } from '@/src/pages/dashboard/LabPage';
import { MapsPage } from '@/src/pages/dashboard/MapsPage';
import { MarketplacePage } from '@/src/pages/dashboard/MarketplacePage';
import { NotificationsPage } from '@/src/pages/dashboard/NotificationsPage';
import { ProfilePage } from '@/src/pages/dashboard/ProfilePage';
import { ProjectsPage } from '@/src/pages/dashboard/ProjectsPage';
import { SettingsPage } from '@/src/pages/dashboard/SettingsPage';
import { SocialPage } from '@/src/pages/dashboard/SocialPage';
import { TeamPage } from '@/src/pages/dashboard/TeamPage';
import { WorkflowBuilderPage } from '@/src/pages/dashboard/WorkflowBuilderPage';
import { WorkforcePage } from '@/src/pages/dashboard/WorkforcePage';

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  return (
    <AuthProvider>
      <GoogleWorkspaceProvider>
        <NavigationProvider>
          {mapsQuotaExceeded ? (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          ) : null}
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path={ROUTES.HOME} element={<LandingPage />} />
              </Route>

              {/* Authentication & Onboarding Routes */}
              <Route element={<AuthLayout />}>
                <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
                <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                <Route path={ROUTES.ONBOARDING} element={<OnboardingPage />} />
              </Route>

              {/* Dashboard Workspace Routes */}
              <Route path={ROUTES.DASHBOARD} element={<DashboardLayout />}>
                <Route index element={<DashboardOverviewPage />} />
                <Route path="inbox" element={<InboxPage />} />
                <Route path="workforce" element={<WorkforcePage />} />
                <Route path="clients" element={<ClientsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="automations" element={<AutomationsPage />} />
                <Route path="workflow-builder" element={<WorkflowBuilderPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="social" element={<SocialPage />} />
                <Route path="files" element={<FilesPage />} />
                <Route path="maps" element={<MapsPage />} />
                <Route path="marketplace" element={<MarketplacePage />} />
                <Route path="integrations" element={<IntegrationsPage />} />
                <Route path="insights" element={<InsightsPage />} />
                <Route path="lab" element={<LabPage />} />
                <Route path="autopilot-lab" element={<Navigate to={ROUTES.LAB} replace />} />
                <Route path="team" element={<TeamPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="billing" element={<BillingPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="help" element={<HelpPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </NavigationProvider>
      </GoogleWorkspaceProvider>
    </AuthProvider>
  );
}
