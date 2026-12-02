import { getSupabaseClient } from '@/src/lib/supabase';
import type { OnboardingProfile, OnboardingRole } from '@/src/types/platform';

export interface OnboardingLoadResult {
  profile: OnboardingProfile | null;
  migrationRequired: boolean;
  error: string | null;
}

function isMissingTable(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export function deriveRecommendations(profile: OnboardingProfile): {
  agents: string[];
  integrations: string[];
} {
  const agents = new Set<string>(['executive-inbox-triage']);
  const integrations = new Set<string>(['gemini']);

  const role = profile.roleCategory;
  if (role === 'freelancer' || role === 'agency' || role === 'business_owner') {
    agents.add('client-follow-up-strategist');
    agents.add('invoice-reconciliation-assistant');
    integrations.add('gmail');
    integrations.add('paystack');
  }
  if (role === 'developer') {
    agents.add('release-notes-developer-ai');
    agents.add('market-brief-researcher');
    integrations.add('notion');
    integrations.add('slack');
  }
  if (role === 'content_creator') {
    agents.add('social-content-repurposer');
    integrations.add('instagram');
    integrations.add('youtube');
  }
  if (role === 'remote_worker') {
    agents.add('market-brief-researcher');
    integrations.add('google_calendar');
    integrations.add('slack');
  }

  for (const app of profile.currentApps) {
    const slug = app.toLowerCase();
    if (slug.includes('gmail')) integrations.add('gmail');
    if (slug.includes('drive')) integrations.add('google_drive');
    if (slug.includes('calendar')) integrations.add('google_calendar');
    if (slug.includes('slack')) integrations.add('slack');
    if (slug.includes('notion')) integrations.add('notion');
    if (slug.includes('linkedin')) integrations.add('linkedin');
    if (slug.includes('instagram')) integrations.add('instagram');
    if (slug.includes('whatsapp')) integrations.add('whatsapp_business');
  }

  return {
    agents: Array.from(agents),
    integrations: Array.from(integrations),
  };
}

export function getDefaultOnboardingProfile(): OnboardingProfile {
  return {
    primaryUse: [],
    primaryUseCustom: '',
    roleCategory: 'freelancer',
    servicesProvided: [],
    servicesCustom: '',
    currentApps: [],
    currentAppsCustom: '',
    repetitiveTasks: [],
    repetitiveTasksCustom: '',
    desiredResponsibilities: [],
    desiredResponsibilitiesCustom: '',
    clientProjectVolume: '1-5',
    productivityChallenges: [],
    productivityChallengesCustom: '',
    recommendedAgents: ['executive-inbox-triage', 'client-follow-up-strategist'],
    recommendedIntegrations: ['gmail', 'gemini'],
    skipped: false,
    completedAt: null,
  };
}

export const onboardingService = {
  async loadProfile(userId: string | null): Promise<OnboardingLoadResult> {
    const client = getSupabaseClient();
    if (!client || !userId) {
      return { profile: null, migrationRequired: false, error: null };
    }

    const { data, error } = await client
      .from('user_onboarding_responses')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return {
        profile: null,
        migrationRequired: isMissingTable(error.code),
        error: isMissingTable(error.code)
          ? 'Database migration 20261201_platform_core_and_integrations.sql must be applied in Supabase before onboarding responses can load.'
          : error.message,
      };
    }

    if (!data) {
      return { profile: null, migrationRequired: false, error: null };
    }

    return {
      profile: {
        userId: String(data.user_id),
        primaryUse: Array.isArray(data.primary_use) ? data.primary_use.map(String) : [],
        primaryUseCustom: data.primary_use_custom ? String(data.primary_use_custom) : '',
        roleCategory: (data.role_category as OnboardingRole) ?? 'freelancer',
        servicesProvided: Array.isArray(data.services_provided)
          ? data.services_provided.map(String)
          : [],
        servicesCustom: data.services_custom ? String(data.services_custom) : '',
        currentApps: Array.isArray(data.current_apps) ? data.current_apps.map(String) : [],
        currentAppsCustom: data.current_apps_custom ? String(data.current_apps_custom) : '',
        repetitiveTasks: Array.isArray(data.repetitive_tasks)
          ? data.repetitive_tasks.map(String)
          : [],
        repetitiveTasksCustom: data.repetitive_tasks_custom
          ? String(data.repetitive_tasks_custom)
          : '',
        desiredResponsibilities: Array.isArray(data.desired_responsibilities)
          ? data.desired_responsibilities.map(String)
          : [],
        desiredResponsibilitiesCustom: data.desired_responsibilities_custom
          ? String(data.desired_responsibilities_custom)
          : '',
        clientProjectVolume: String(data.client_project_volume ?? '1-5'),
        productivityChallenges: Array.isArray(data.productivity_challenges)
          ? data.productivity_challenges.map(String)
          : [],
        productivityChallengesCustom: data.productivity_challenges_custom
          ? String(data.productivity_challenges_custom)
          : '',
        recommendedAgents: Array.isArray(data.recommended_agents)
          ? data.recommended_agents.map(String)
          : [],
        recommendedIntegrations: Array.isArray(data.recommended_integrations)
          ? data.recommended_integrations.map(String)
          : [],
        skipped: Boolean(data.skipped),
        completedAt: data.completed_at ? String(data.completed_at) : null,
      },
      migrationRequired: false,
      error: null,
    };
  },

  async saveProfile(
    userId: string | null,
    profile: OnboardingProfile
  ): Promise<{ ok: boolean; persistedToDatabase: boolean; message: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        persistedToDatabase: false,
        message: 'Supabase client is not configured.',
      };
    }

    if (!userId) {
      return {
        ok: false,
        persistedToDatabase: false,
        message: 'Sign in to your account to save onboarding preferences permanently.',
      };
    }

    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session || sessionData.session.user.id !== userId) {
      return {
        ok: false,
        persistedToDatabase: false,
        message: 'Your session expired. Sign in again to save onboarding responses.',
      };
    }

    const recs = deriveRecommendations(profile);
    const enriched: OnboardingProfile = {
      ...profile,
      userId,
      recommendedAgents: recs.agents,
      recommendedIntegrations: recs.integrations,
      completedAt: profile.skipped ? null : new Date().toISOString(),
    };

    const { error } = await client.from('user_onboarding_responses').upsert(
      {
        user_id: userId,
        primary_use: enriched.primaryUse,
        primary_use_custom: enriched.primaryUseCustom || null,
        role_category: enriched.roleCategory,
        services_provided: enriched.servicesProvided,
        services_custom: enriched.servicesCustom || null,
        current_apps: enriched.currentApps,
        current_apps_custom: enriched.currentAppsCustom || null,
        repetitive_tasks: enriched.repetitiveTasks,
        repetitive_tasks_custom: enriched.repetitiveTasksCustom || null,
        desired_responsibilities: enriched.desiredResponsibilities,
        desired_responsibilities_custom: enriched.desiredResponsibilitiesCustom || null,
        client_project_volume: enriched.clientProjectVolume,
        productivity_challenges: enriched.productivityChallenges,
        productivity_challenges_custom: enriched.productivityChallengesCustom || null,
        recommended_agents: enriched.recommendedAgents,
        recommended_integrations: enriched.recommendedIntegrations,
        skipped: enriched.skipped,
        completed_at: enriched.completedAt,
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      return {
        ok: false,
        persistedToDatabase: false,
        message: isMissingTable(error.code)
          ? 'Onboarding table user_onboarding_responses is not yet migrated in Supabase. Apply 20261201_platform_core_and_integrations.sql first.'
          : error.message,
      };
    }

    await Promise.all([
      client.from('profiles').upsert(
        {
          id: userId,
          email: sessionData.session.user.email ?? null,
          onboarding_completed: !enriched.skipped,
        },
        { onConflict: 'id' }
      ),
      client.auth.updateUser({
        data: { onboarding_completed: !enriched.skipped },
      }),
    ]);

    return {
      ok: true,
      persistedToDatabase: true,
      message: enriched.skipped
        ? 'Onboarding skipped and saved to your account. You can complete it anytime from Profile.'
        : 'Onboarding answers saved to your Supabase account and applied to your dashboard.',
    };
  },
};
