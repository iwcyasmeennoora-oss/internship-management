import { z } from 'zod';

const emailSchema = z.string().trim().email().max(254);

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must not exceed 128 characters.');

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  preferMemoryRefresh: z.boolean().optional().default(false),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).max(4096).optional(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must differ from current password.',
    path: ['newPassword'],
  });

export const bootstrapAdminSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(120).optional(),
  adminCode: z.string().trim().min(2).max(32).optional(),
});

export const createInternAccountSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().min(2).max(120),
  internCode: z.string().trim().min(2).max(32).optional(),
  departmentId: z.string().uuid(),
  cohortId: z.string().uuid(),
  supervisorAdminId: z.string().uuid().nullable().optional(),
  roleTitle: z.string().trim().min(2).max(120).default('Software Engineering Intern'),
  workMode: z.enum(['On-Site', 'Remote', 'Hybrid']).default('On-Site'),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  sendInviteEmail: z.boolean().optional().default(true),
  temporaryPassword: passwordSchema.optional(),
});

export const updateAccountStatusSchema = z.object({
  accountStatus: z.enum(['Active', 'Deactivated']),
});

export const createAdminAccountSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().min(2).max(120),
  adminCode: z.string().trim().min(2).max(32).optional(),
  title: z.string().trim().min(2).max(120).default('Program Administrator'),
  departmentId: z.string().uuid().nullable().optional(),
  canApproveTrials: z.boolean().default(true),
  canIssueDocuments: z.boolean().default(true),
  canManageAdmins: z.boolean().default(false),
  sendInviteEmail: z.boolean().optional().default(true),
  temporaryPassword: passwordSchema.optional(),
});

export const updateAdminPermissionsSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  canApproveTrials: z.boolean().optional(),
  canIssueDocuments: z.boolean().optional(),
  canManageAdmins: z.boolean().optional(),
  accountStatus: z.enum(['Active', 'Deactivated']).optional(),
});
