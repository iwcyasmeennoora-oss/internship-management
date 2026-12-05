export interface AuthAdminProfile {
  adminProfileId: string;
  adminCode: string | null;
  title: string;
  departmentId: string | null;
  canApproveTrials: boolean;
  canIssueDocuments: boolean;
  canManageAdmins: boolean;
}

export interface AuthInternProfile {
  internProfileId: string;
  internCode: string;
  departmentId: string;
  cohortId: string;
  supervisorAdminId: string | null;
  roleTitle: string;
  internshipStatus: string;
  trialStatus: string;
  accountStatus: 'Active' | 'Deactivated';
}

export interface AuthUser {
  userId: string;
  authUserId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: 'intern' | 'admin';
  accountStatus: 'Active' | 'Deactivated';
  adminProfile: AuthAdminProfile | null;
  internProfile: AuthInternProfile | null;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresAt: number | null;
  csrfToken: string;
  user: AuthUser;
  refreshToken?: string;
}

export interface BackendHealthStatus {
  status: string;
  service: string;
  phase: string;
  databaseConfigured: boolean;
  authConfigured: boolean;
  adminAuthConfigured: boolean;
  database: {
    configured: boolean;
    connected: boolean;
    runtimeVerified: boolean;
    rlsRoleActive: boolean;
  };
}
