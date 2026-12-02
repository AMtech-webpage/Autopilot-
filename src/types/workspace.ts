export type WorkspaceRoleFocus =
  | 'operations'
  | 'engineering'
  | 'marketing'
  | 'executive';

export interface WorkspaceDraftProfile {
  workspaceName: string;
  teamSize: string;
  primaryFocus: WorkspaceRoleFocus;
}

export interface ModuleReadinessSummary {
  route: string;
  moduleName: string;
  stage: 'Design System Ready' | 'Awaiting Backend' | 'Planned';
  summary: string;
}
