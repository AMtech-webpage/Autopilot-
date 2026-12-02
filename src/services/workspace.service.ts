import { getSupabaseConfig } from '@/src/lib/supabase';
import type { WorkspaceDraftProfile } from '@/src/types/workspace';

export interface WorkspaceSaveResult {
  persistedToBackend: boolean;
  message: string;
}

/**
 * Workspace service contract prepared for future Supabase PostgreSQL persistence.
 */
export const workspaceService = {
  isConnected(): boolean {
    return getSupabaseConfig().isConfigured;
  },

  async saveOnboardingPreferences(
    _draft: WorkspaceDraftProfile
  ): Promise<WorkspaceSaveResult> {
    return {
      persistedToBackend: false,
      message:
        'Onboarding preferences validated locally. Connect Supabase in Stage 2+ to persist workspace records to PostgreSQL.',
    };
  },
};
